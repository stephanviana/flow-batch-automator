import { randomUUID } from 'node:crypto';
import { taskInputSchema, type TaskSummary } from '@flow-batch/protocol';
import { HttpError } from '../security/errors.js';
import type { QueueDatabase, TaskRecord } from './database.js';
import { QueueRepository, queueHash } from './repository.js';
import { orderRetryRestriction } from './flow-retries.js';

export class TaskSubstitutions {
  constructor(readonly database: QueueDatabase) {}

  requireIdle(clientId: string): void {
    const sql = this.database.connection;
    const control = sql
      .prepare('SELECT operator_paused FROM queue_controls WHERE client_id=?')
      .get(clientId);
    const authorized = sql
      .prepare(
        'SELECT 1 FROM clients WHERE id=? AND authorized_at IS NOT NULL AND revoked_at IS NULL',
      )
      .get(clientId);
    const active = sql
      .prepare(
        "SELECT 1 FROM queue_tasks WHERE state IN ('dispatching','submitted','generating','download_pending','uncertain') LIMIT 1",
      )
      .get();
    if (!authorized || control?.operator_paused !== 1 || active)
      throw new HttpError(
        409,
        'Pause an authorized executor and review active outcomes before substitution',
      );
  }

  link(
    original: TaskRecord,
    replacementId: string,
    requestId: string,
    evidence: unknown,
    now: number,
  ): void {
    const replacement = this.database.task(replacementId, original.clientId);
    if (
      replacement.input.executor !== 'google-flow' ||
      original.input.executor !== 'google-flow' ||
      replacement.input.flow.batchId !== original.input.flow.batchId
    )
      throw new HttpError(409, 'Substitution owner or batch mismatch');
    this.database.connection
      .prepare(
        `INSERT INTO queue_task_substitutions
      (original_task_id,replacement_task_id,request_id,authorized_at,original_input_hash,replacement_input_hash,evidence)
      VALUES(?,?,?,?,?,?,?)`,
      )
      .run(
        original.summary.id,
        replacementId,
        requestId,
        now,
        queueHash(original.input),
        queueHash(replacement.input),
        JSON.stringify(evidence),
      );
    this.database.event(
      original.summary.id,
      original.summary.state,
      now,
      null,
      `operator-substitution:${replacementId}`,
    );
    this.database.event(
      replacementId,
      replacement.summary.state,
      now,
      null,
      `substitutes:${original.summary.id}`,
    );
  }

  replacePending(
    clientId: string,
    requestId: string,
    taskIds: string[],
    userAuthorized: true,
    now = Date.now(),
  ): TaskSummary[] {
    if (
      userAuthorized !== true ||
      !taskIds.length ||
      new Set(taskIds).size !== taskIds.length
    )
      throw new HttpError(
        409,
        'Explicit authorization and distinct pending takes required',
      );
    return this.database.transaction(() => {
      this.requireIdle(clientId);
      const previous = this.database.connection
        .prepare(
          'SELECT original_task_id,replacement_task_id FROM queue_task_substitutions WHERE request_id=?',
        )
        .all(requestId);
      if (previous.length) {
        if (
          previous.length !== taskIds.length ||
          previous.some(
            (row) => !taskIds.includes(String(row.original_task_id)),
          )
        )
          throw new HttpError(409, 'Substitution request changed');
        return previous.map(
          (row) =>
            this.database.task(String(row.replacement_task_id), clientId)
              .summary,
        );
      }
      const originals = taskIds.map((id) => this.database.task(id, clientId));
      for (const original of originals) {
        const restriction = orderRetryRestriction(
          this.database,
          original.summary.id,
        );
        if (
          restriction ||
          original.input.executor !== 'google-flow' ||
          original.input.flow.driver !== 'browser-rpc' ||
          original.summary.state !== 'queued' ||
          original.summary.attemptCount !== 0
        )
          throw new HttpError(
            409,
            restriction ??
              'Only unattempted queued RPC takes may be substituted',
          );
      }
      const inputs = originals.map((original) => {
        if (original.input.executor !== 'google-flow')
          throw new HttpError(409, 'Real take required');
        return taskInputSchema.parse({
          ...original.input,
          taskKey: randomUUID(),
          flow: {
            ...original.input.flow,
            driver: 'browser-ui',
            approval: { ...original.input.flow.approval, approvedAt: now },
          },
        });
      });
      const replacements = new QueueRepository(
        this.database,
      ).enqueueInTransaction(clientId, requestId, inputs, now);
      originals.forEach((original, index) => {
        this.database.change(
          original,
          'cancelled',
          now,
          'operator-transport-substitution',
        );
        this.link(
          this.database.task(original.summary.id, clientId),
          replacements[index]!.id,
          requestId,
          { kind: 'pending-transport', userAuthorized },
          now,
        );
      });
      return replacements;
    });
  }
}
