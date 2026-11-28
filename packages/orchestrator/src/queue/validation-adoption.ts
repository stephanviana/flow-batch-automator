import { randomUUID } from 'node:crypto';
import {
  flowExecuteSchema,
  flowResultSchema,
  queueCheckpointSchema,
  taskInputSchema,
  queueProgressSchema,
} from '@flow-batch/protocol';
import { z } from 'zod';
import { HttpError } from '../security/errors.js';
import type { QueueDatabase } from './database.js';
import { FlowProgress } from './flow-progress.js';
import { TaskSubstitutions } from './task-substitutions.js';
import { queueHash } from './repository.js';
import { orderRetryRestriction } from './flow-retries.js';

const eventSchema = z.object({
  at: z.number(),
  payload: z.union([queueProgressSchema, queueCheckpointSchema]),
});
const receiptSchema = z.object({
  command: flowExecuteSchema,
  events: z.array(eventSchema),
  verification: z.object({
    operationId: z.string(),
    mediaId: z.string(),
    originalLibraryAssetId: z.string(),
    downloadId: z.string(),
  }),
});

// Local maintenance entry point. Receipts must come from the actual native
// executor journal and its Chrome-confirmed download, checked before adoption.
export function adoptNativeValidation(
  database: QueueDatabase,
  clientId: string,
  originalTaskId: string,
  requestId: string,
  receipt: unknown,
  userAuthorized: true,
  now = Date.now(),
): string {
  if (userAuthorized !== true)
    throw new HttpError(409, 'Explicit adoption authorization required');
  const evidence = receiptSchema.parse(receipt);
  return database.transaction(() => {
    const substitutions = new TaskSubstitutions(database);
    substitutions.requireIdle(clientId);
    const prior = database.connection
      .prepare(
        'SELECT replacement_task_id,request_id,evidence FROM queue_task_substitutions WHERE original_task_id=?',
      )
      .get(originalTaskId);
    if (prior) {
      if (
        prior.request_id !== requestId ||
        queueHash(JSON.parse(String(prior.evidence))) !== queueHash(evidence)
      )
        throw new HttpError(409, 'Original take already substituted');
      return String(prior.replacement_task_id);
    }
    const original = database.task(originalTaskId, clientId);
    const command = evidence.command;
    const restriction = orderRetryRestriction(database, originalTaskId);
    if (restriction) throw new HttpError(409, restriction);
    if (
      original.input.executor !== 'google-flow' ||
      original.summary.state !== 'failed' ||
      command.flow.driver !== 'browser-ui' ||
      command.flow.approval.imageGenerations !== 0 ||
      command.flow.approval.videoGenerations !== 1 ||
      command.sourceImage?.taskId !== originalTaskId ||
      command.flow.imageSourceTaskKey !== original.input.taskKey ||
      queueHash(command.original) !== queueHash(original.input.original)
    )
      throw new HttpError(
        409,
        'Validation must match the failed take and confirmed image',
      );
    for (const key of [
      'projectId',
      'batchId',
      'imageModel',
      'videoModel',
      'aspect',
      'reference',
    ] as const)
      if (
        JSON.stringify(command.flow[key]) !==
        JSON.stringify(original.input.flow[key])
      )
        throw new HttpError(409, 'Validation materials or model changed');
    const generated = database.connection
      .prepare(
        "SELECT payload FROM queue_checkpoints WHERE task_id=? AND stage='image_generated' ORDER BY sequence DESC LIMIT 1",
      )
      .get(originalTaskId);
    if (
      !generated ||
      JSON.parse(String(generated.payload)).mediaId !==
        command.sourceImage.mediaId
    )
      throw new HttpError(
        409,
        'Validation frame differs from the original generated image',
      );
    const completion = evidence.events.find(
      (event) =>
        event.payload.type === 'queue-progress' &&
        event.payload.state === 'completed',
    );
    if (
      !completion ||
      completion.payload.type !== 'queue-progress' ||
      completion.payload.state !== 'completed'
    )
      throw new HttpError(409, 'Native completion receipt missing');
    const rawResult = flowResultSchema.parse(completion.payload.result);
    const verified = evidence.verification;
    if (
      rawResult.simulated ||
      rawResult.videoMediaId !== verified.originalLibraryAssetId ||
      rawResult.operationId !== verified.operationId ||
      rawResult.downloadId !== verified.downloadId ||
      rawResult.imageMediaId !== command.sourceImage.mediaId
    )
      throw new HttpError(
        409,
        'Validation download or verified video identity mismatch',
      );
    const result = flowResultSchema.parse({
      ...rawResult,
      videoMediaId: verified.mediaId,
    });
    const input = taskInputSchema.parse({
      ...original.input,
      taskKey: randomUUID(),
      flow: command.flow,
    });
    database.connection
      .prepare(
        `INSERT INTO queue_tasks
      (id,client_id,task_key,input,input_hash,state,attempt_count,max_attempts,revision,created_at,updated_at,next_attempt_at,active_attempt_id,connection_id,generation_id,result,batch_id)
      VALUES(?,?,?,?,?,'completed',1,1,1,?,?,?,?,?,?,?,?)`,
      )
      .run(
        command.taskId,
        clientId,
        input.taskKey,
        JSON.stringify(input),
        queueHash(input),
        command.flow.approval.approvedAt,
        completion!.at,
        now,
        command.attemptId,
        command.taskId,
        `flow-${command.attemptId}`,
        JSON.stringify(result),
        command.flow.batchId ?? null,
      );
    database.connection
      .prepare(
        `INSERT INTO queue_attempts(id,task_id,number,connection_id,started_at,finished_at,state,generation_id)
      VALUES(?,?,1,?,?,?,'completed',?)`,
      )
      .run(
        command.attemptId,
        command.taskId,
        command.taskId,
        command.flow.approval.approvedAt,
        completion!.at,
        `flow-${command.attemptId}`,
      );
    for (const event of evidence.events) {
      if (
        event.payload.taskId !== command.taskId ||
        event.payload.attemptId !== command.attemptId ||
        (event.payload.type === 'queue-progress' &&
          (!('generationId' in event.payload) ||
            event.payload.generationId !== `flow-${command.attemptId}`))
      )
        throw new HttpError(409, 'Validation event belongs to another attempt');
      if (event.payload.type === 'queue-checkpoint') {
        const checkpoint = queueCheckpointSchema.parse(
          event.payload.stage === 'video_ready'
            ? { ...event.payload, mediaId: verified.mediaId }
            : event.payload,
        );
        database.connection
          .prepare(
            'INSERT INTO queue_checkpoints(task_id,attempt_id,stage,at,payload) VALUES(?,?,?,?,?)',
          )
          .run(
            command.taskId,
            command.attemptId,
            checkpoint.stage,
            event.at,
            JSON.stringify(checkpoint),
          );
      }
      database.event(
        command.taskId,
        event.payload.type === 'queue-progress'
          ? event.payload.state
          : event.payload.stage === 'download_started'
            ? 'download_pending'
            : 'generating',
        event.at,
        command.attemptId,
        'native-validation-journal',
      );
    }
    substitutions.link(original, command.taskId, requestId, evidence, now);
    new FlowProgress(database).validateCompletion(
      database.task(command.taskId, clientId),
      result,
    );
    database.connection
      .prepare(
        'UPDATE queue_tasks SET active_attempt_id=NULL,connection_id=NULL WHERE id=?',
      )
      .run(command.taskId);
    return command.taskId;
  });
}
