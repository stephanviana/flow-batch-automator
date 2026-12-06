import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import {
  taskStateSchema,
  queueSnapshotSchema,
  type TaskInput,
  type TaskSummary,
  type QueueSnapshot,
} from '@flow-batch/protocol';
import type { QueueDatabase, TaskRecord } from './database.js';
import { HttpError } from '../security/errors.js';
import { BatchStore } from '../persistence/batches.js';
import { VISIBLE_QUEUE_TASK } from './visibility.js';
import { CURRENT_QUEUE_TASK } from './task-links.js';
import { FlowImages } from './flow-images.js';
import { FlowRetries } from './flow-retries.js';
import {
  FLOW_TAKE_INTERVAL_MS,
  FLOW_DISPATCH_TIMEOUT_MS,
} from './flow-timing.js';
export { FLOW_TAKE_INTERVAL_MS } from './flow-timing.js';

export function queueHash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export class QueueRepository {
  constructor(readonly database: QueueDatabase) {}

  enqueue(
    clientId: string,
    requestId: string,
    tasks: TaskInput[],
    now = Date.now(),
  ): TaskSummary[] {
    return this.database.transaction(() =>
      this.enqueueInTransaction(clientId, requestId, tasks, now),
    );
  }

  enqueueInTransaction(
    clientId: string,
    requestId: string,
    tasks: TaskInput[],
    now: number,
  ): TaskSummary[] {
    const sql = this.database.connection;
    const hash = queueHash(tasks);
    const previous = sql
      .prepare(
        'SELECT body_hash,task_ids FROM queue_requests WHERE client_id=? AND request_id=?',
      )
      .get(clientId, requestId);
    if (previous) {
      if (previous.body_hash !== hash)
        throw new HttpError(409, 'Request ID reused with different tasks');
      return z
        .array(z.uuid())
        .parse(JSON.parse(String(previous.task_ids)))
        .map((id) => this.database.task(id, clientId).summary);
    }
    sql
      .prepare('INSERT OR IGNORE INTO queue_controls (client_id) VALUES (?)')
      .run(clientId);
    const ids = tasks.map((input) => this.insert(clientId, input, now));
    sql
      .prepare(
        'INSERT INTO queue_requests (client_id,request_id,body_hash,task_ids) VALUES (?,?,?,?)',
      )
      .run(clientId, requestId, hash, JSON.stringify(ids));
    return ids.map((id) => this.database.task(id, clientId).summary);
  }

  private insert(clientId: string, input: TaskInput, now: number): string {
    const sql = this.database.connection;
    const hash = queueHash(input);
    const existing = sql
      .prepare(
        'SELECT id,input_hash FROM queue_tasks WHERE client_id=? AND task_key=?',
      )
      .get(clientId, input.taskKey);
    if (existing) {
      if (existing.input_hash !== hash)
        throw new HttpError(409, 'Task key reused with different materials');
      return String(existing.id);
    }
    const id = randomUUID();
    if (input.executor === 'google-flow')
      new FlowImages(sql).sourceTake(clientId, input);
    const batchId =
      input.executor === 'google-flow' ? input.flow.batchId : undefined;
    if (batchId && input.executor === 'google-flow') {
      if (
        sql
          .prepare(
            'SELECT 1 FROM order_dispatches d JOIN dispatch_closures x ON x.dispatch_id=d.dispatch_id WHERE d.batch_id=?',
          )
          .get(batchId)
      )
        throw new HttpError(
          409,
          'Este grupo foi encerrado após revisão. Nenhum take pode ser acrescentado.',
        );
      if (
        sql
          .prepare(
            'SELECT 1 FROM order_dispatches d JOIN production_orders o ON o.id=d.order_id WHERE d.batch_id=? AND o.archived_at IS NOT NULL',
          )
          .get(batchId)
      )
        throw new HttpError(409, 'Este pedido foi removido da lista.');
      const batch = new BatchStore(sql).get(clientId, batchId);
      if (batch.status !== 'ready' || batch.projectId !== input.flow.projectId)
        throw new HttpError(409, 'Batch project does not match task');
    }
    sql
      .prepare(
        "INSERT INTO queue_tasks (id,client_id,task_key,input,input_hash,state,max_attempts,created_at,updated_at,next_attempt_at,batch_id) VALUES (?,?,?,?,?,'queued',?,?,?,?,?)",
      )
      .run(
        id,
        clientId,
        input.taskKey,
        JSON.stringify(input),
        hash,
        input.maxAttempts,
        now,
        now,
        now,
        batchId ?? null,
      );
    this.database.event(id, 'queued', now, null, 'enqueued');
    return id;
  }

  control(clientId: string, running: boolean): void {
    if (running && this.blocked())
      throw new HttpError(409, 'Resolve uncertain outcomes before starting');
    this.database.connection
      .prepare(
        'INSERT INTO queue_controls (client_id,running,operator_paused) VALUES (?,?,?) ON CONFLICT(client_id) DO UPDATE SET running=excluded.running,operator_paused=excluded.operator_paused',
      )
      .run(clientId, Number(running), Number(!running));
  }

  canPrepareDispatch(clientId: string): boolean {
    return !this.blocked() && !this.operatorPaused(clientId);
  }

  operatorPaused(clientId: string): boolean {
    return (
      this.database.connection
        .prepare('SELECT operator_paused FROM queue_controls WHERE client_id=?')
        .get(clientId)?.operator_paused === 1
    );
  }

  startDispatch(clientId: string): void {
    if (this.blocked()) return;
    this.database.connection
      .prepare(
        'INSERT INTO queue_controls (client_id,running) VALUES (?,1) ON CONFLICT(client_id) DO UPDATE SET running=1 WHERE operator_paused=0',
      )
      .run(clientId);
  }

  blocked(): boolean {
    return Boolean(
      this.database.connection
        .prepare("SELECT 1 FROM queue_tasks WHERE state='uncertain' LIMIT 1")
        .get(),
    );
  }

  snapshot(clientId: string, visibleOnly = false): QueueSnapshot {
    const sql = this.database.connection;
    const visibility = visibleOnly ? ` AND ${VISIBLE_QUEUE_TASK}` : '';
    const rows = sql
      .prepare(
        `SELECT q.id FROM queue_tasks q WHERE q.client_id=? AND ${CURRENT_QUEUE_TASK}${visibility} ORDER BY CASE WHEN state='uncertain' THEN 0 WHEN state IN ('dispatching','submitted','generating','download_pending') THEN 1 WHEN state='queued' THEN 2 ELSE 3 END,CASE WHEN state IN ('completed','failed','cancelled') THEN -sequence ELSE sequence END LIMIT 50`,
      )
      .all(clientId);
    const counts = Object.fromEntries(
      taskStateSchema.options.map((state) => [state, 0]),
    );
    for (const row of sql
      .prepare(
        `SELECT q.state,COUNT(*) AS count FROM queue_tasks q WHERE q.client_id=? AND ${CURRENT_QUEUE_TASK}${visibility} GROUP BY q.state`,
      )
      .all(clientId))
      counts[String(row.state)] = Number(row.count);
    return queueSnapshotSchema.parse({
      running:
        sql
          .prepare('SELECT running FROM queue_controls WHERE client_id=?')
          .get(clientId)?.running === 1,
      blockedByReview: this.blocked(),
      tasks: rows.map(
        (row) => this.database.task(String(row.id), clientId).summary,
      ),
      counts,
    });
  }

  active(): TaskRecord | undefined {
    const row = this.database.connection
      .prepare(
        "SELECT id FROM queue_tasks WHERE state IN ('dispatching','submitted','generating','download_pending') LIMIT 1",
      )
      .get();
    return row ? this.database.task(String(row.id)) : undefined;
  }

  nextDispatchAt(record: TaskRecord): number {
    const scheduled = record.summary.nextAttemptAt;
    if (record.input.executor !== 'google-flow') return scheduled;
    const completed = this.database.connection
      .prepare(
        `SELECT MAX(updated_at) AS finished_at FROM queue_tasks
                WHERE state='completed' AND json_extract(input,'$.executor')='google-flow'`,
      )
      .get()?.finished_at;
    return typeof completed === 'number'
      ? Math.max(scheduled, completed + FLOW_TAKE_INTERVAL_MS)
      : scheduled;
  }

  candidate(
    clientIds: string[],
    flowClientIds: string[] = [],
    modernFlowClientIds: string[] = [],
    videoFolderClientIds: string[] = [],
    flowRetryClientIds: string[] = [],
    browserRpcClientIds: string[] = [],
  ): TaskRecord | undefined {
    if (!clientIds.length || this.blocked()) return undefined;
    const placeholders = (ids: string[]): string =>
      ids.map(() => '?').join(',');
    const include = (ids: string[]): string =>
      ids.length ? ` OR q.client_id IN (${placeholders(ids)})` : '';
    const row = this.database.connection
      .prepare(
        `SELECT q.id FROM queue_tasks q
         JOIN queue_controls c ON c.client_id=q.client_id
         JOIN clients a ON a.id=q.client_id
         WHERE q.state='queued' AND c.running=1
           AND a.authorized_at IS NOT NULL AND a.revoked_at IS NULL
           AND q.client_id IN (${placeholders(clientIds)})
           AND (json_extract(q.input,'$.executor')='simulation'${include(flowClientIds)})
           AND ((json_extract(q.input,'$.flow.imageSourceTaskKey') IS NULL
                 AND json_extract(q.input,'$.flow.output') IS NULL)${include(modernFlowClientIds)})
           AND (json_extract(q.input,'$.flow.output.root') IS NULL${include(videoFolderClientIds)})
           AND (q.attempt_count=0 OR json_extract(q.input,'$.executor')='simulation'${include(flowRetryClientIds)})
           AND (COALESCE(json_extract(q.input,'$.flow.driver'),'')<>'browser-rpc'${include(browserRpcClientIds)})
           AND (
             json_extract(q.input,'$.flow.imageSourceTaskKey') IS NULL
             OR EXISTS (
               SELECT 1 FROM queue_tasks s
               LEFT JOIN queue_task_substitutions replacement ON replacement.original_task_id=s.id
               LEFT JOIN queue_tasks current_source ON current_source.id=replacement.replacement_task_id
               WHERE s.client_id=q.client_id
                 AND s.task_key=json_extract(q.input,'$.flow.imageSourceTaskKey')
                 AND CASE WHEN current_source.id=q.id THEN s.state
                   ELSE COALESCE(current_source.state,s.state) END IN ('completed','cancelled')
             )
           )
         ORDER BY COALESCE((SELECT original.sequence FROM queue_task_substitutions s
           JOIN queue_tasks original ON original.id=s.original_task_id
           WHERE s.replacement_task_id=q.id),q.sequence),q.sequence LIMIT 1`,
      )
      .get(
        ...clientIds,
        ...flowClientIds,
        ...modernFlowClientIds,
        ...videoFolderClientIds,
        ...flowRetryClientIds,
        ...browserRpcClientIds,
      );
    return row ? this.database.task(String(row.id)) : undefined;
  }

  claim(
    id: string,
    connectionId: string,
    now = Date.now(),
  ): (TaskRecord & { flowApprovalAt: number | undefined }) | undefined {
    return this.database.transaction(() => {
      if (this.active() || this.blocked()) return undefined;
      const record = this.database.task(id);
      if (
        record.summary.state !== 'queued' ||
        this.nextDispatchAt(record) > now ||
        record.summary.attemptCount >= record.summary.maxAttempts
      )
        return undefined;
      const allowed = this.database.connection
        .prepare(
          'SELECT q.running FROM queue_controls q JOIN clients c ON c.id=q.client_id WHERE q.client_id=? AND c.authorized_at IS NOT NULL AND c.revoked_at IS NULL',
        )
        .get(record.clientId);
      if (allowed?.running !== 1) return undefined;
      const number = record.summary.attemptCount + 1;
      const flowApprovalAt = new FlowRetries(this.database).approvalAt(
        record,
        number,
        now,
      );
      if (
        record.input.executor === 'google-flow' &&
        flowApprovalAt === undefined
      )
        return undefined;
      const attemptId = randomUUID();
      this.database.connection
        .prepare(
          "UPDATE queue_tasks SET state='dispatching',attempt_count=?,revision=revision+1,active_attempt_id=?,connection_id=?,deadline_at=?,updated_at=?,generation_id=NULL,result=NULL,last_error=NULL,safe_to_retry=0 WHERE id=?",
        )
        .run(
          number,
          attemptId,
          connectionId,
          now +
            (record.input.executor === 'google-flow'
              ? FLOW_DISPATCH_TIMEOUT_MS
              : 5000),
          now,
          id,
        );
      this.database.connection
        .prepare(
          "INSERT INTO queue_attempts (id,task_id,number,connection_id,started_at,state) VALUES (?,?,?,?,?,'dispatching')",
        )
        .run(attemptId, id, number, connectionId, now);
      this.database.event(
        id,
        'dispatching',
        now,
        attemptId,
        'dispatch-intent-persisted',
      );
      return { ...this.database.task(id), flowApprovalAt };
    });
  }
}
