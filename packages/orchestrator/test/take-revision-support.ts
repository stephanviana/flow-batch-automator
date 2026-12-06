import assert from 'node:assert/strict';
import type { TestContext } from 'node:test';
import { randomUUID } from 'node:crypto';
import {
  stableImportId,
  type FlowRevisionPreparation,
  type TaskSummary,
} from '@flow-batch/protocol';
import { blockedFixture } from './dispatch-recovery-support.js';
import { flowInput } from './flow-support.js';
import { QueueDatabase } from '../src/queue/database.js';
import { QueueRepository } from '../src/queue/repository.js';
import { QueueMutations } from '../src/queue/mutations.js';
import { BatchStore } from '../src/persistence/batches.js';

type BaseFixture = Awaited<ReturnType<typeof blockedFixture>>;
export type ApiReply = Awaited<ReturnType<BaseFixture['f']['app']['inject']>>;
export interface RevisionFixture extends BaseFixture {
  clientId: string;
  database: QueueDatabase;
  queue: QueueRepository;
  mutations: QueueMutations;
  original: ReturnType<typeof flowInput>;
  task: TaskSummary;
  mediaId: string;
  connectionId: string;
  api: (path: string, payload?: Record<string, unknown>) => Promise<ApiReply>;
  draft: FlowRevisionPreparation;
}
export async function refusedTake(
  t: TestContext,
  failure:
    | 'video-refused'
    | 'video-timeout'
    | 'image-unconfirmed'
    | 'completed' = 'video-refused',
): Promise<RevisionFixture> {
  const fixture = await blockedFixture(t);
  const { f, repository, order, batchId } = fixture;
  const clientId = String(
    f.database
      .prepare('SELECT client_id FROM dispatch_commands WHERE id=?')
      .get(fixture.commandId)!.client_id,
  );
  const database = new QueueDatabase(f.database);
  const queue = new QueueRepository(database);
  const mutations = new QueueMutations(database);
  const original = flowInput();
  original.flow.batchId = batchId;
  if (failure === 'completed') {
    original.flow.driver = 'browser-ui';
    original.flow.seed = null;
    original.flow.maxVideoCredits = 25;
    original.flow.output = {
      root: 'Flow',
      directory: 'Videos/revision-fixture',
      filename: '02-Body.mp4',
    };
  }
  const batches = new BatchStore(f.database);
  batches.action(clientId, {
    action: 'attach',
    id: batchId,
    expectedRevision: batches.get(clientId, batchId).revision,
    projectId: original.flow.projectId,
  });
  const manifest = repository.get(order.id).preparation!.manifests[0]!;
  original.taskKey = await stableImportId([
    'flow-import-v1',
    batchId,
    manifest.id,
    manifest.tasks[0]!.id,
  ]);
  const [task] = queue.enqueue(clientId, randomUUID(), [original]);
  assert.ok(task);
  queue.control(clientId, true);
  const connectionId = randomUUID();
  const active = queue.claim(task.id, connectionId)!;
  const base = { taskId: task.id, attemptId: active.activeAttemptId! };
  mutations.progress(clientId, connectionId, {
    ...base,
    type: 'queue-progress',
    state: 'submitted',
    generationId: `flow-${base.attemptId}`,
  });
  mutations.checkpoint(clientId, connectionId, {
    ...base,
    type: 'queue-checkpoint',
    stage: 'reference_uploaded',
    mediaId: randomUUID(),
  });
  mutations.progress(clientId, connectionId, {
    ...base,
    type: 'queue-progress',
    state: 'generating',
    generationId: `flow-${base.attemptId}`,
  });
  const mediaId = randomUUID();
  const operationId = randomUUID();
  if (failure !== 'image-unconfirmed') {
    mutations.checkpoint(clientId, connectionId, {
      ...base,
      type: 'queue-checkpoint',
      stage: 'image_generated',
      mediaId,
    });
    mutations.checkpoint(clientId, connectionId, {
      ...base,
      type: 'queue-checkpoint',
      stage: 'video_submitted',
      operationId,
    });
  }
  if (failure === 'completed') {
    const videoMediaId = randomUUID(),
      downloadId = randomUUID();
    mutations.checkpoint(clientId, connectionId, {
      ...base,
      type: 'queue-checkpoint',
      stage: 'video_ready',
      mediaId: videoMediaId,
    });
    mutations.progress(clientId, connectionId, {
      ...base,
      type: 'queue-progress',
      state: 'download_pending',
      generationId: `flow-${base.attemptId}`,
    });
    mutations.checkpoint(clientId, connectionId, {
      ...base,
      type: 'queue-checkpoint',
      stage: 'download_started',
      downloadId,
    });
    mutations.progress(clientId, connectionId, {
      ...base,
      type: 'queue-progress',
      state: 'completed',
      generationId: `flow-${base.attemptId}`,
      result: {
        simulated: false,
        outputFile: 'Flow/Videos/revision-fixture/02-Body.mp4',
        imageMediaId: mediaId,
        videoMediaId,
        operationId,
        downloadId,
        description: 'Synthetic browser completion',
      },
    });
    queue.control(clientId, false);
  } else {
    mutations.progress(clientId, connectionId, {
      ...base,
      type: 'queue-progress',
      state: failure === 'video-timeout' ? 'uncertain' : 'failed',
      error: {
        code: {
          'video-refused': 'flow_unsafe_generation',
          'video-timeout': 'flow_video_timeout',
          'image-unconfirmed': 'flow_response_invalid',
        }[failure],
        message: 'Synthetic Flow failure',
        retryable: false,
        notSubmitted: false,
      },
    });
  }
  f.database
    .prepare('UPDATE queue_controls SET running=0 WHERE client_id=?')
    .run(clientId);
  const url = `/manage/takes/${task.id}`;
  const api = async (
    path: string,
    payload?: Record<string, unknown>,
  ): Promise<ApiReply> =>
    f.app.inject({
      method: payload === undefined ? 'GET' : 'POST',
      url: url + path,
      headers: fixture.headers,
      ...(payload === undefined ? {} : { payload }),
    });
  const draft = {
    requestId: randomUUID(),
    expectedRevision: database.task(task.id).summary.revision,
    content: {
      copy: 'Confira os detalhes do produto.',
      videoPrompt: 'Single presenter says: Confira os detalhes do produto.',
      reason: 'Revisão da fala após a recusa.',
    },
  };
  return {
    ...fixture,
    clientId,
    database,
    queue,
    mutations,
    original,
    task,
    mediaId,
    connectionId,
    api,
    draft,
  };
}
