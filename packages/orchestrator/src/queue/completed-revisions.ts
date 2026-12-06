import { randomUUID } from 'node:crypto';
import {
  taskInputSchema,
  type FlowExecute,
  type FlowTakeRevision,
} from '@flow-batch/protocol';
import { HttpError } from '../security/errors.js';
import type { QueueDatabase, TaskRecord } from './database.js';
import { FlowImages } from './flow-images.js';
import { orderRetryRestriction } from './flow-retries.js';
import { QueueRepository } from './repository.js';
import { TaskSubstitutions } from './task-substitutions.js';

export class CompletedRevisions {
  constructor(private readonly database: QueueDatabase) {}

  image(record: TaskRecord): NonNullable<FlowExecute['sourceImage']> {
    if (
      record.input.executor !== 'google-flow' ||
      record.input.flow.driver !== 'browser-ui' ||
      !record.input.flow.output ||
      record.summary.state !== 'completed' ||
      !record.summary.result ||
      record.summary.result.simulated
    )
      throw new HttpError(
        409,
        'A revisão exige um vídeo real concluído com destino registrado.',
      );
    const result = record.summary.result;
    this.requireCurrentAuthorizedTake(record);
    const source = new FlowImages(this.database.connection).forAttempt(
      record,
      record.summary.attemptCount + 1,
    );
    const detail = this.database.detail(record.summary.id, record.clientId);
    const attempt = detail.attempts.at(-1);
    const downloaded = detail.checkpoints.find(
      ({ checkpoint }) =>
        checkpoint.attemptId === attempt?.id &&
        checkpoint.stage === 'download_started' &&
        checkpoint.downloadId === result.downloadId,
    );
    if (
      !source ||
      source.mediaId !== result.imageMediaId ||
      attempt?.state !== 'completed' ||
      !downloaded
    )
      throw new HttpError(
        409,
        'A imagem e o download anterior precisam estar confirmados.',
      );
    return source;
  }

  private requireCurrentAuthorizedTake(record: TaskRecord): void {
    const restriction = orderRetryRestriction(this.database, record.summary.id);
    if (restriction) throw new HttpError(409, restriction);
    const sql = this.database.connection;
    if (
      sql
        .prepare(
          'SELECT 1 FROM queue_task_substitutions WHERE original_task_id=?',
        )
        .get(record.summary.id)
    )
      throw new HttpError(
        409,
        'Este take já possui uma versão substituta. Consulte o diagnóstico.',
      );
    if (
      !sql
        .prepare(
          'SELECT 1 FROM clients WHERE id=? AND authorized_at IS NOT NULL AND revoked_at IS NULL',
        )
        .get(record.clientId)
    )
      throw new HttpError(
        409,
        'O executor deste take precisa estar autorizado.',
      );
  }

  authorize(record: TaskRecord, revision: FlowTakeRevision): string {
    const source = this.image(record);
    const substitutions = new TaskSubstitutions(this.database);
    substitutions.requireIdle(record.clientId);
    if (record.input.executor !== 'google-flow' || !record.input.flow.output)
      throw new HttpError(409, 'Take real com destino registrado necessário.');
    const now = Date.now();
    const filename = record.input.flow.output.filename
      .replace(/\.mp4$/, '')
      .slice(0, 30);
    const input = taskInputSchema.parse({
      ...record.input,
      taskKey: randomUUID(),
      original: {
        ...record.input.original,
        copy: revision.content.copy,
        videoPrompt: revision.content.videoPrompt,
      },
      flow: {
        ...record.input.flow,
        imageSourceTaskKey:
          record.input.flow.imageSourceTaskKey ?? record.input.taskKey,
        output: {
          ...record.input.flow.output,
          filename: `${filename}--revisao-${revision.id}.mp4`,
        },
        approval: { approvedAt: now, imageGenerations: 0, videoGenerations: 1 },
      },
    });
    const [replacement] = new QueueRepository(
      this.database,
    ).enqueueInTransaction(record.clientId, revision.id, [input], now);
    if (!replacement) throw new HttpError(409, 'A revisão não foi registrada.');
    substitutions.link(
      record,
      replacement.id,
      revision.id,
      {
        kind: 'completed-content-revision',
        revisionId: revision.id,
        sourceImage: source,
        previousResult: record.summary.result,
        userAuthorized: true,
      },
      now,
    );
    return replacement.id;
  }
}
