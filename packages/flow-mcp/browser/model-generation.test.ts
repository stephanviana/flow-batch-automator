import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { QueueCheckpoint, QueueProgress } from '@flow-batch/protocol';
import { rpcFixture, browserCommand } from './rpc-fixture.js';

test('Nano Banana 3 generation uses its registered catalog usage, one UI image and one video with Chrome-confirmed download', async (t) => {
  const f = await rpcFixture(t, 12, true);
  const command = await browserCommand(f.home);
  command.flow.imageModel = 'BELUGA_THINKING_MED';
  command.flow.videoModel = 'veo_3_1_i2v_lite';
  const events: (QueueCheckpoint | QueueProgress)[] = [];
  await f.executor.run(command, new AbortController().signal, (event) =>
    events.push(event),
  );
  const result = events.at(-1);
  assert.ok(
    result?.type === 'queue-progress' && result.state === 'completed',
    JSON.stringify(events),
  );
  assert.deepEqual(
    await f.page.evaluate(
      () => (globalThis as typeof globalThis & { counts: unknown }).counts,
    ),
    { images: 1, videos: 1 },
  );
  assert.equal(
    events.filter((event) => event.type === 'queue-checkpoint').length,
    5,
  );
  assert.equal(
    f.requests.filter((request) => request.rpcId === 'HTrJv').length,
    1,
  );
});
