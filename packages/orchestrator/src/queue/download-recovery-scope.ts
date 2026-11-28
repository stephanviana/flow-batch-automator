import {
  downloadRecoveryCommandSchema,
  type DownloadRecoveryCommand,
} from '@flow-batch/protocol';
import type { QueueDatabase, TaskRecord } from './database.js';
import { orderRetryRestriction } from './flow-retries.js';
import { HttpError } from '../security/errors.js';

export function requireRecoveryScope(
  database: QueueDatabase,
  record: TaskRecord,
): void {
  if (
    record.summary.state !== 'uncertain' ||
    !['video_submitted', 'video_ready'].includes(record.summary.step ?? '') ||
    record.input.executor !== 'google-flow' ||
    !['browser-rpc', 'browser-ui'].includes(record.input.flow.driver ?? '')
  )
    throw new HttpError(
      409,
      'A recuperação exige um vídeo enviado pelo navegador, ainda sem download iniciado.',
    );
  const restriction = orderRetryRestriction(database, record.summary.id);
  if (restriction) throw new HttpError(409, restriction);
  const authorized = database.connection
    .prepare(
      "SELECT 1 FROM clients WHERE id=? AND extension_id='flow-browser' AND authorized_at IS NOT NULL AND revoked_at IS NULL",
    )
    .get(record.clientId);
  if (!authorized)
    throw new HttpError(403, 'O executor deste take não está autorizado.');
  if (
    database.connection
      .prepare(
        "SELECT 1 FROM queue_tasks WHERE state IN ('dispatching','submitted','generating','download_pending') LIMIT 1",
      )
      .get()
  )
    throw new HttpError(
      409,
      'Aguarde o trabalho ativo antes de recuperar um download.',
    );
}

export function recoveryCommand(
  database: QueueDatabase,
  record: TaskRecord,
  recoveryId: string,
): DownloadRecoveryCommand {
  requireRecoveryScope(database, record);
  const detail = database.detail(record.summary.id, record.clientId);
  const attempt = detail.attempts.at(-1);
  if (!attempt || attempt.number !== record.summary.attemptCount)
    throw new HttpError(409, 'Tentativa original não confirmada.');
  const checkpoints = detail.checkpoints.filter(
    (c) => c.checkpoint.attemptId === attempt.id,
  );
  const image = checkpoints.find((c) =>
    ['image_generated', 'image_reused'].includes(c.checkpoint.stage),
  )?.checkpoint;
  const video = checkpoints.find(
    (c) => c.checkpoint.stage === 'video_submitted',
  )?.checkpoint;
  if (
    !image ||
    !('mediaId' in image) ||
    video?.stage !== 'video_submitted' ||
    record.input.executor !== 'google-flow'
  )
    throw new HttpError(
      409,
      'Faltam os IDs confirmados da imagem ou do envio do vídeo.',
    );
  const ready = checkpoints.find(
    (c) => c.checkpoint.stage === 'video_ready',
  )?.checkpoint;
  return downloadRecoveryCommandSchema.parse({
    recoveryId,
    taskId: record.summary.id,
    attemptId: attempt.id,
    projectId: record.input.flow.projectId,
    imageMediaId: image.mediaId,
    operationId: video.operationId,
    ...(ready?.stage === 'video_ready' ? { videoMediaId: ready.mediaId } : {}),
    output: record.input.flow.output,
  });
}
