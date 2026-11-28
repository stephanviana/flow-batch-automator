import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import {
  flowExecuteSchema,
  type QueueCheckpoint,
  type QueueProgress,
  type TaskSummary,
  type FlowExecute,
} from '@flow-batch/protocol';
import { queueFixture } from './queue-support.js';
import { flowInput } from './flow-support.js';
import { TaskSubstitutions } from '../src/queue/task-substitutions.js';
import { FlowImages } from '../src/queue/flow-images.js';
import { adoptNativeValidation } from '../src/queue/validation-adoption.js';

type Setup = Awaited<ReturnType<typeof queueFixture>> & {
  input: ReturnType<typeof flowInput>;
  original: TaskSummary;
  substitutions: TaskSubstitutions;
};
type Receipt = {
  command: FlowExecute;
  events: { at: number; payload: QueueCheckpoint | QueueProgress }[];
  verification: {
    operationId: string;
    mediaId: string;
    originalLibraryAssetId: string;
    downloadId: string;
  };
};

async function setup(t: TestContext): Promise<Setup> {
  const f = await queueFixture(t);
  const input = flowInput();
  input.flow = {
    ...input.flow,
    driver: 'browser-rpc',
    seed: null,
    maxVideoCredits: 25,
    batchId: randomUUID(),
    output: {
      root: 'Flow',
      directory: 'Videos/test',
      filename: '01-Gancho.mp4',
    },
  };
  f.database
    .prepare(
      `INSERT INTO flow_batches(id,client_id,name,mode,status,project_id,project_title,created_at,updated_at)
    VALUES(?,?,'Test','new-project','ready',?,'Test',?,?)`,
    )
    .run(
      input.flow.batchId!,
      f.clientId,
      input.flow.projectId,
      Date.now(),
      Date.now(),
    );
  const [original] = f.repository.enqueue(f.clientId, randomUUID(), [input]);
  assert.ok(original);
  f.repository.control(f.clientId, false);
  return {
    ...f,
    input,
    original,
    substitutions: new TaskSubstitutions(f.queueDatabase),
  };
}

async function failedSource(
  t: TestContext,
): Promise<Setup & { receipt: Receipt }> {
  const f = await setup(t);
  f.repository.control(f.clientId, true);
  const connectionId = randomUUID();
  const active = f.repository.claim(f.original.id, connectionId)!;
  const base = { taskId: f.original.id, attemptId: active.activeAttemptId! };
  const progress = (state: 'submitted' | 'generating'): boolean =>
    f.mutations.progress(f.clientId, connectionId, {
      type: 'queue-progress',
      ...base,
      state,
      generationId: `flow-${base.attemptId}`,
    });
  progress('submitted');
  f.mutations.checkpoint(f.clientId, connectionId, {
    type: 'queue-checkpoint',
    ...base,
    stage: 'reference_uploaded',
    mediaId: 'reference',
  });
  progress('generating');
  f.mutations.checkpoint(f.clientId, connectionId, {
    type: 'queue-checkpoint',
    ...base,
    stage: 'image_generated',
    mediaId: 'confirmed-frame',
  });
  f.mutations.progress(f.clientId, connectionId, {
    type: 'queue-progress',
    ...base,
    state: 'failed',
    error: {
      code: 'flow_unusual_activity',
      message: 'Refused',
      retryable: false,
      notSubmitted: false,
    },
  });
  f.repository.control(f.clientId, false);
  const command = flowExecuteSchema.parse({
    type: 'flow-execute',
    taskId: randomUUID(),
    attemptId: randomUUID(),
    attemptNumber: 1,
    original: f.input.original,
    flow: {
      ...f.input.flow,
      driver: 'browser-ui',
      maxVideoCredits: 10,
      imageSourceTaskKey: f.input.taskKey,
      output: { ...f.input.flow.output, filename: '02-Body-validation.mp4' },
      approval: {
        approvedAt: Date.now(),
        imageGenerations: 0,
        videoGenerations: 1,
      },
    },
    sourceImage: { taskId: f.original.id, mediaId: 'confirmed-frame' },
  });
  const identity = { taskId: command.taskId, attemptId: command.attemptId };
  const result = {
    simulated: false as const,
    outputFile: 'Flow/Videos/test/02-Body-validation.mp4',
    downloadId: randomUUID(),
    imageMediaId: 'confirmed-frame',
    videoMediaId: 'library-asset',
    operationId: 'native-media',
    description: 'Actual native executor receipt fixture',
  };
  const payloads: (QueueCheckpoint | QueueProgress)[] = [
    {
      type: 'queue-progress',
      ...identity,
      state: 'submitted',
      generationId: `flow-${command.attemptId}`,
    },
    {
      type: 'queue-progress',
      ...identity,
      state: 'generating',
      generationId: `flow-${command.attemptId}`,
    },
    {
      type: 'queue-checkpoint',
      ...identity,
      stage: 'image_reused',
      mediaId: 'confirmed-frame',
      sourceTaskId: f.original.id,
    },
    {
      type: 'queue-checkpoint',
      ...identity,
      stage: 'video_submitted',
      operationId: 'native-media',
    },
    {
      type: 'queue-checkpoint',
      ...identity,
      stage: 'video_ready',
      mediaId: 'library-asset',
    },
    {
      type: 'queue-progress',
      ...identity,
      state: 'download_pending',
      generationId: `flow-${command.attemptId}`,
    },
    {
      type: 'queue-checkpoint',
      ...identity,
      stage: 'download_started',
      downloadId: result.downloadId,
    },
    {
      type: 'queue-progress',
      ...identity,
      state: 'completed',
      generationId: `flow-${command.attemptId}`,
      result,
    },
  ];
  const receipt = {
    command,
    events: payloads.map((payload, index) => ({
      at: Date.now() + index,
      payload,
    })),
    verification: {
      operationId: 'native-media',
      mediaId: 'native-media',
      originalLibraryAssetId: 'library-asset',
      downloadId: result.downloadId,
    },
  };
  return { ...f, receipt };
}

test('pending substitutions preserve original inputs, dependencies, budget and request idempotency', async (t) => {
  const f = await setup(t);
  const [dependent] = f.repository.enqueue(f.clientId, randomUUID(), [
    {
      ...f.input,
      taskKey: randomUUID(),
      take: 'CTA',
      flow: {
        ...f.input.flow,
        imageSourceTaskKey: f.input.taskKey,
        output: { ...f.input.flow.output!, filename: '03-CTA.mp4' },
        approval: { ...f.input.flow.approval, imageGenerations: 0 },
      },
    },
  ]);
  assert.ok(dependent);
  const requestId = randomUUID();
  const ids = [f.original.id, dependent.id];
  const replacements = f.substitutions.replacePending(
    f.clientId,
    requestId,
    ids,
    true,
  );
  assert.equal(f.queueDatabase.task(f.original.id).summary.state, 'cancelled');
  assert.deepEqual(f.queueDatabase.task(f.original.id).input, f.input);
  const source = f.queueDatabase.task(replacements[0]!.id);
  assert.equal(source.input.executor, 'google-flow');
  if (source.input.executor !== 'google-flow')
    throw new Error('Expected real take');
  assert.equal(source.input.flow.driver, 'browser-ui');
  assert.equal(source.input.flow.maxVideoCredits, 25);
  assert.equal(f.repository.snapshot(f.clientId).counts.cancelled, 0);
  assert.equal(f.repository.snapshot(f.clientId).counts.queued, 2);
  assert.deepEqual(
    f.substitutions
      .replacePending(f.clientId, requestId, ids, true)
      .map((x) => x.id),
    replacements.map((x) => x.id),
  );
  const child = f.queueDatabase.task(replacements[1]!.id).input;
  if (child.executor !== 'google-flow') throw new Error('Expected real take');
  assert.equal(
    new FlowImages(f.database).sourceTake(f.clientId, child)?.id,
    source.summary.id,
  );
  assert.throws(
    () => new FlowImages(f.database).resolve(f.clientId, child),
    /complete/,
  );
  f.repository.control(f.clientId, true);
  assert.equal(
    f.repository.candidate(
      [f.clientId],
      [f.clientId],
      [f.clientId],
      [f.clientId],
      [f.clientId],
      [f.clientId],
    )?.summary.id,
    source.summary.id,
  );
});

test('invalid group rolls back every pending replacement and requires an idle paused executor', async (t) => {
  const f = await setup(t);
  f.repository.control(f.clientId, true);
  assert.throws(
    () =>
      f.substitutions.replacePending(
        f.clientId,
        randomUUID(),
        [f.original.id],
        true,
      ),
    /Pause/,
  );
  f.repository.control(f.clientId, false);
  assert.throws(
    () =>
      f.substitutions.replacePending(
        f.clientId,
        randomUUID(),
        [f.original.id, randomUUID()],
        true,
      ),
    /not found/,
  );
  assert.equal(f.queueDatabase.task(f.original.id).summary.state, 'queued');
  assert.equal(
    f.database
      .prepare('SELECT COUNT(*) AS total FROM queue_task_substitutions')
      .get()?.total,
    0,
  );
});

test('adoption preserves the failed attempt and resolves the original generator image without another generation', async (t) => {
  const f = await failedSource(t);
  const requestId = randomUUID();
  const id = adoptNativeValidation(
    f.queueDatabase,
    f.clientId,
    f.original.id,
    requestId,
    f.receipt,
    true,
  );
  assert.equal(id, f.receipt.command.taskId);
  assert.equal(f.queueDatabase.task(f.original.id).summary.state, 'failed');
  assert.equal(f.queueDatabase.task(id).summary.state, 'completed');
  assert.equal(f.repository.snapshot(f.clientId).counts.failed, 0);
  const completed = f.queueDatabase.task(id).summary.result;
  assert.ok(completed && !completed.simulated);
  assert.equal(completed.videoMediaId, 'native-media');
  const input = {
    ...f.input,
    taskKey: randomUUID(),
    take: 'CTA',
    flow: {
      ...f.input.flow,
      imageSourceTaskKey: f.input.taskKey,
      approval: { ...f.input.flow.approval, imageGenerations: 0 as const },
    },
  };
  assert.deepEqual(new FlowImages(f.database).resolve(f.clientId, input), {
    taskId: f.original.id,
    mediaId: 'confirmed-frame',
  });
  assert.equal(
    adoptNativeValidation(
      f.queueDatabase,
      f.clientId,
      f.original.id,
      requestId,
      f.receipt,
      true,
    ),
    id,
  );
});

test('adoption rejects mismatched download evidence without importing a completion', async (t) => {
  const f = await failedSource(t);
  const changed = {
    ...f.receipt,
    verification: { ...f.receipt.verification, downloadId: randomUUID() },
  };
  assert.throws(
    () =>
      adoptNativeValidation(
        f.queueDatabase,
        f.clientId,
        f.original.id,
        randomUUID(),
        changed,
        true,
      ),
    /download/,
  );
  assert.equal(f.repository.snapshot(f.clientId).counts.failed, 1);
  assert.equal(
    f.database
      .prepare('SELECT COUNT(*) AS total FROM queue_task_substitutions')
      .get()?.total,
    0,
  );
});
