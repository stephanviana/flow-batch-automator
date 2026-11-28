import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { queueFixture } from './queue-support.js';
import { flowInput } from './flow-support.js';

test('RPC tasks wait for a protocol v10 browser connection without rewriting their inputs', async (t) => {
  const f = await queueFixture(t);
  const input = flowInput();
  input.flow = {
    ...input.flow,
    driver: 'browser-rpc',
    seed: null,
    maxVideoCredits: 25,
  };
  const [queued] = f.repository.enqueue(f.clientId, randomUUID(), [input]);
  assert.ok(queued);
  f.repository.control(f.clientId, true);
  const ids = [f.clientId];
  const registered = f.queueDatabase.detail(queued.id, f.clientId).input;
  assert.equal(f.repository.candidate(ids, ids, ids, ids, ids), undefined);
  assert.equal(
    f.repository.candidate(ids, ids, ids, ids, ids, ids)?.summary.id,
    queued.id,
  );
  assert.deepEqual(
    f.queueDatabase.detail(queued.id, f.clientId).input,
    registered,
  );
  f.repository.control(f.clientId, false);
  assert.equal(f.repository.candidate(ids, ids, ids, ids, ids, ids), undefined);
});

for (const code of ['flow_captcha_interaction_required', 'flow_driver_retired'])
  test(`retired transport interruption stops the queue: ${code}`, async (t) => {
    const f = await queueFixture(t);
    const input = flowInput();
    input.flow = {
      ...input.flow,
      driver: 'browser-rpc',
      seed: null,
      maxVideoCredits: 25,
    };
    const [queued] = f.repository.enqueue(f.clientId, randomUUID(), [input]);
    assert.ok(queued);
    f.repository.control(f.clientId, true);
    const connection = randomUUID();
    const attempt = f.repository.claim(queued.id, connection);
    assert.ok(attempt?.activeAttemptId);
    f.mutations.progress(f.clientId, connection, {
      type: 'queue-progress',
      taskId: queued.id,
      attemptId: attempt.activeAttemptId,
      state: 'failed',
      error: {
        code,
        message: 'Confira o Chrome.',
        notSubmitted: true,
        retryable: false,
      },
    });
    const snapshot = f.repository.snapshot(f.clientId);
    assert.equal(snapshot.running, false);
    assert.equal(f.repository.operatorPaused(f.clientId), true);
    assert.equal(snapshot.tasks[0]?.state, 'failed');
    assert.equal(snapshot.tasks[0]?.lastError?.notSubmitted, true);
    assert.equal(snapshot.tasks[0]?.attemptCount, 1);
  });

for (const driver of ['browser-ui', 'browser-rpc'] as const)
  test(`activity refusal stops ${driver} before any following take without authorizing a replay`, async (t) => {
    const f = await queueFixture(t);
    const input = flowInput();
    input.flow = { ...input.flow, driver, seed: null, maxVideoCredits: 25 };
    const [queued, following] = f.repository.enqueue(f.clientId, randomUUID(), [
      input,
      { ...input, taskKey: randomUUID(), take: 'Body' },
    ]);
    assert.ok(queued && following);
    f.repository.control(f.clientId, true);
    const connection = randomUUID();
    const attempt = f.repository.claim(queued.id, connection);
    assert.ok(attempt?.activeAttemptId);
    f.mutations.progress(f.clientId, connection, {
      type: 'queue-progress',
      taskId: queued.id,
      attemptId: attempt.activeAttemptId,
      state: 'failed',
      error: {
        code: 'flow_unusual_activity',
        message: 'O Flow recusou o envio.',
        notSubmitted: false,
        retryable: true,
      },
    });
    const snapshot = f.repository.snapshot(f.clientId);
    const failed = snapshot.tasks.find((task) => task.id === queued.id);
    assert.equal(snapshot.running, false);
    assert.equal(failed?.state, 'failed');
    assert.equal(failed?.lastError?.notSubmitted, false);
    assert.equal(failed?.lastError?.retryable, false);
    assert.equal(failed?.attemptCount, 1);
    assert.equal(failed?.maxAttempts, 1);
    assert.equal(
      snapshot.tasks.find((task) => task.id === following.id)?.state,
      'queued',
    );
    const ids = [f.clientId];
    assert.equal(
      f.repository.candidate(ids, ids, ids, ids, ids, ids),
      undefined,
    );
  });
