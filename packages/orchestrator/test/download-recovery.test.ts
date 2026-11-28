import assert from 'node:assert/strict';
import { randomUUID, webcrypto } from 'node:crypto';
import { test, type TestContext } from 'node:test';
import {
  BROWSER_EXECUTOR_ID,
  challengeSchema,
  pairingReceiptSchema,
  signaturePayload,
  type Challenge,
  type QueueCheckpoint,
} from '@flow-batch/protocol';
import { approve, fixture, type Fixture } from './support.js';
import { flowInput } from './flow-support.js';
import { bodyDigest } from '../src/security/signatures.js';
import { QueueDatabase } from '../src/queue/database.js';
import { QueueRepository } from '../src/queue/repository.js';
import { QueueMutations } from '../src/queue/mutations.js';
import { FlowRetries } from '../src/queue/flow-retries.js';

function nativeHeaders(f: Fixture): Record<string, string> {
  return { host: f.headers.host, 'x-flow-executor': BROWSER_EXECUTOR_ID };
}

async function nativeProof(
  f: Fixture,
  clientId: string,
  target: Challenge['target'],
  body = '',
): Promise<Record<string, string>> {
  const method = body ? 'POST' : 'GET';
  const issued = await f.app.inject({
    method: 'POST',
    url: '/api/challenges',
    headers: nativeHeaders(f),
    payload: {
      clientId,
      method,
      target,
      bodyDigest: bodyDigest(Buffer.from(body)),
    },
  });
  assert.equal(issued.statusCode, 200, issued.body);
  const challenge = challengeSchema.parse(issued.json());
  const signature = Buffer.from(
    await webcrypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      f.key.privateKey,
      new TextEncoder().encode(signaturePayload(challenge)),
    ),
  ).toString('base64url');
  return {
    ...nativeHeaders(f),
    'x-flow-client': clientId,
    'x-flow-challenge': challenge.challengeId,
    'x-flow-signature': signature,
    ...(body ? { 'content-type': 'application/json' } : {}),
  };
}

type NativeFixture = Fixture & {
  clientId: string;
  management: Record<string, string>;
  queueDatabase: QueueDatabase;
  repository: QueueRepository;
  mutations: QueueMutations;
};

interface UncertainRpcTask {
  taskId: string;
  attemptId: string;
  projectId: string;
  imageMediaId: string;
  operationId: string;
  videoMediaId: string;
  revision: number;
  output: ReturnType<typeof flowInput>['flow']['output'];
}

async function nativeFixture(t: TestContext): Promise<NativeFixture> {
  const f = await fixture(t);
  const pairing = await f.app.inject({
    method: 'POST',
    url: '/api/pairing',
    headers: nativeHeaders(f),
    payload: { publicKey: f.publicKey },
  });
  assert.equal(pairing.statusCode, 200, pairing.body);
  const receipt = pairingReceiptSchema.parse(pairing.json());
  const management = await approve(f, receipt);
  const queueDatabase = new QueueDatabase(f.database);
  return {
    ...f,
    clientId: receipt.clientId,
    management,
    queueDatabase,
    repository: new QueueRepository(queueDatabase),
    mutations: new QueueMutations(queueDatabase),
  };
}

function makeUncertainRpcTask(
  f: NativeFixture,
  driver: 'browser-rpc' | 'browser-ui' = 'browser-rpc',
  videoAlreadyReady = false,
): UncertainRpcTask {
  const input = flowInput();
  input.flow = {
    ...input.flow,
    driver,
    seed: null,
    maxVideoCredits: 25,
    output: {
      root: 'Flow',
      directory: 'Videos/produto-1',
      filename: '01-Gancho.mp4',
    },
  };
  const [queued] = f.repository.enqueue(f.clientId, randomUUID(), [input]);
  assert.ok(queued);
  f.repository.control(f.clientId, true);
  const connectionId = randomUUID();
  const claimed = f.repository.claim(queued.id, connectionId);
  assert.ok(claimed?.activeAttemptId);
  const attemptId = claimed.activeAttemptId;
  const imageMediaId = randomUUID();
  const operationId = randomUUID();
  const videoMediaId = driver === 'browser-ui' ? randomUUID() : operationId;
  const base = {
    type: 'queue-progress' as const,
    taskId: queued.id,
    attemptId,
    generationId: `flow-${attemptId}`,
  };
  f.mutations.progress(f.clientId, connectionId, {
    ...base,
    state: 'submitted',
  });
  f.mutations.checkpoint(f.clientId, connectionId, {
    type: 'queue-checkpoint',
    taskId: queued.id,
    attemptId,
    stage: 'reference_uploaded',
    mediaId: randomUUID(),
  });
  f.mutations.progress(f.clientId, connectionId, {
    ...base,
    state: 'generating',
  });
  f.mutations.checkpoint(f.clientId, connectionId, {
    type: 'queue-checkpoint',
    taskId: queued.id,
    attemptId,
    stage: 'image_generated',
    mediaId: imageMediaId,
  });
  f.mutations.checkpoint(f.clientId, connectionId, {
    type: 'queue-checkpoint',
    taskId: queued.id,
    attemptId,
    stage: 'video_submitted',
    operationId,
  });
  if (videoAlreadyReady)
    f.mutations.checkpoint(f.clientId, connectionId, {
      type: 'queue-checkpoint',
      taskId: queued.id,
      attemptId,
      stage: 'video_ready',
      mediaId: videoMediaId,
    });
  f.mutations.progress(f.clientId, connectionId, {
    ...base,
    state: 'uncertain',
    error: {
      code: 'flow_response_invalid',
      message: 'O Flow não confirmou a operação enviada.',
      notSubmitted: false,
      retryable: false,
    },
  });
  const detail = f.queueDatabase.detail(queued.id, f.clientId);
  return {
    taskId: queued.id,
    attemptId,
    projectId: input.flow.projectId,
    imageMediaId,
    operationId,
    videoMediaId,
    revision: detail.task.revision,
    output: input.flow.output,
  };
}

for (const driver of ['browser-rpc', 'browser-ui'] as const)
  for (const videoAlreadyReady of [false, true])
    test(`download recovery ${driver} completes with an existing video_ready checkpoint: ${videoAlreadyReady}`, async (t) => {
      const f = await nativeFixture(t);
      const task = makeUncertainRpcTask(f, driver, videoAlreadyReady);
      const stale = await f.app.inject({
        method: 'POST',
        url: `/manage/takes/${task.taskId}/download-recovery`,
        headers: f.management,
        payload: {
          requestId: randomUUID(),
          expectedRevision: task.revision + 1,
          userAuthorized: true,
        },
      });
      assert.equal(stale.statusCode, 409);

      const requestId = randomUUID();
      const approvalBody = {
        requestId,
        expectedRevision: task.revision,
        userAuthorized: true,
      };
      const authorized = await f.app.inject({
        method: 'POST',
        url: `/manage/takes/${task.taskId}/download-recovery`,
        headers: f.management,
        payload: approvalBody,
      });
      assert.equal(authorized.statusCode, 200, authorized.body);
      assert.deepEqual(authorized.json(), {
        recoveryId: requestId,
        taskId: task.taskId,
        attemptId: task.attemptId,
        state: 'authorized',
        errorCode: null,
      });

      // Idempotent repeat succeeds; conflicting payload or second active request fails.
      const repeated = await f.app.inject({
        method: 'POST',
        url: `/manage/takes/${task.taskId}/download-recovery`,
        headers: f.management,
        payload: approvalBody,
      });
      assert.equal(repeated.statusCode, 200);
      const duplicateActive = await f.app.inject({
        method: 'POST',
        url: `/manage/takes/${task.taskId}/download-recovery`,
        headers: f.management,
        payload: { ...approvalBody, requestId: randomUUID() },
      });
      assert.equal(duplicateActive.statusCode, 409);

      const callRecovery = async (
        payload: unknown,
      ): Promise<Awaited<ReturnType<typeof f.app.inject>>> => {
        const body = JSON.stringify(payload);
        return f.app.inject({
          method: 'POST',
          url: '/api/queue/download-recovery',
          headers: await nativeProof(
            f,
            f.clientId,
            '/api/queue/download-recovery',
            body,
          ),
          payload: body,
        });
      };

      const claimed = await callRecovery({
        action: 'claim',
        recoveryId: requestId,
      });
      assert.equal(claimed.statusCode, 200, claimed.body);
      assert.deepEqual(claimed.json(), {
        command: {
          recoveryId: requestId,
          taskId: task.taskId,
          attemptId: task.attemptId,
          projectId: task.projectId,
          imageMediaId: task.imageMediaId,
          operationId: task.operationId,
          ...(videoAlreadyReady ? { videoMediaId: task.videoMediaId } : {}),
          output: task.output,
        },
      });

      if (driver === 'browser-rpc' || videoAlreadyReady) {
        const wrongMedia = await callRecovery({
          action: 'video_ready',
          recoveryId: requestId,
          mediaId: randomUUID(),
        });
        assert.equal(wrongMedia.statusCode, 409);
      }
      const videoReady = await callRecovery({
        action: 'video_ready',
        recoveryId: requestId,
        mediaId: task.videoMediaId,
      });
      assert.equal(videoReady.statusCode, 200, videoReady.body);

      const downloadId = randomUUID();
      const downloadStarted = await callRecovery({
        action: 'download_started',
        recoveryId: requestId,
        downloadId,
      });
      assert.equal(downloadStarted.statusCode, 200, downloadStarted.body);

      const result = {
        simulated: false as const,
        outputFile: 'Flow/Videos/produto-1/01-Gancho.mp4',
        downloadId,
        imageMediaId: task.imageMediaId,
        videoMediaId: task.videoMediaId,
        operationId: task.operationId,
        description:
          'Vídeo existente recuperado sem geração; download confirmado pelo Chrome.',
      };
      const completed = await callRecovery({
        action: 'complete',
        recoveryId: requestId,
        result,
      });
      assert.equal(completed.statusCode, 200, completed.body);
      assert.equal(completed.json().state, 'completed');

      const idempotentComplete = await callRecovery({
        action: 'complete',
        recoveryId: requestId,
        result,
      });
      assert.equal(idempotentComplete.statusCode, 200);

      const detail = f.queueDatabase.detail(task.taskId, f.clientId);
      assert.equal(detail.task.state, 'completed');
      assert.equal(detail.task.step, 'download_started');
      assert.equal(detail.task.attemptCount, 1);
      assert.deepEqual(detail.task.result, result);
      assert.equal(detail.attempts.length, 1);
      assert.equal(detail.attempts[0]?.state, 'uncertain');
      assert.deepEqual(
        detail.checkpoints.map(
          (c: { checkpoint: QueueCheckpoint }) => c.checkpoint.stage,
        ),
        [
          'reference_uploaded',
          'image_generated',
          'video_submitted',
          'video_ready',
          'download_started',
        ],
      );
    });

test('failed recovery preserves uncertainty, blocks regeneration once video is located, and allows another recovery', async (t) => {
  const f = await nativeFixture(t);
  const task = makeUncertainRpcTask(f, 'browser-rpc');
  const firstId = randomUUID();
  const auth = await f.app.inject({
    method: 'POST',
    url: `/manage/takes/${task.taskId}/download-recovery`,
    headers: f.management,
    payload: {
      requestId: firstId,
      expectedRevision: task.revision,
      userAuthorized: true,
    },
  });
  assert.equal(auth.statusCode, 200);

  const callRecovery = async (
    payload: unknown,
  ): Promise<Awaited<ReturnType<typeof f.app.inject>>> => {
    const body = JSON.stringify(payload);
    return f.app.inject({
      method: 'POST',
      url: '/api/queue/download-recovery',
      headers: await nativeProof(
        f,
        f.clientId,
        '/api/queue/download-recovery',
        body,
      ),
      payload: body,
    });
  };
  assert.equal(
    (await callRecovery({ action: 'claim', recoveryId: firstId })).statusCode,
    200,
  );
  assert.equal(
    (
      await callRecovery({
        action: 'video_ready',
        recoveryId: firstId,
        mediaId: task.videoMediaId,
      })
    ).statusCode,
    200,
  );
  const failed = await callRecovery({
    action: 'fail',
    recoveryId: firstId,
    code: 'flow_download_timeout',
  });
  assert.equal(failed.statusCode, 200);
  assert.equal(failed.json().state, 'failed');

  const record = f.queueDatabase.task(task.taskId, f.clientId);
  assert.equal(record.summary.state, 'uncertain');
  assert.match(
    new FlowRetries(f.queueDatabase).reason(record) ?? '',
    /vídeo já foi localizado no Flow/,
  );

  const second = await f.app.inject({
    method: 'POST',
    url: `/manage/takes/${task.taskId}/download-recovery`,
    headers: f.management,
    payload: {
      requestId: randomUUID(),
      expectedRevision: record.summary.revision,
      userAuthorized: true,
    },
  });
  assert.equal(second.statusCode, 200, second.body);
});
