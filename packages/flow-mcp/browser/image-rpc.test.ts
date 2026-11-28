import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { QueueCheckpoint, QueueProgress } from '@flow-batch/protocol';
import { browserCommand, rpcFixture, rpcImageEnvelope } from './rpc-fixture.js';
import { GENERATED, PROJECT, SOURCE } from './generation-fixture.js';
import { confirmImage } from '../src/executor/image-readiness.js';

for (const reuse of [false, true]) {
  test(`RPC image handling completes ${reuse ? 'reuse' : 'upload and generation'} without grid thumbnails`, async (t) => {
    const fixture = await rpcFixture(t, 12, true);
    const command = await browserCommand(fixture.home, reuse);
    const events: (QueueCheckpoint | QueueProgress)[] = [];
    await fixture.executor.run(command, AbortSignal.timeout(90000), (event) =>
      events.push(event),
    );
    const completed = events.find(
      (event) => event.type === 'queue-progress' && event.state === 'completed',
    );
    assert.ok(completed, JSON.stringify(events));
    assert.equal(await fixture.page.locator('#grid img').count(), 0);
    assert.deepEqual(
      await fixture.page.evaluate(
        () =>
          (window as unknown as { selectedImages: string[] }).selectedImages,
      ),
      reuse ? [SOURCE] : ['reference-image', GENERATED],
    );
    assert.deepEqual(
      await fixture.page.evaluate(
        () => (window as unknown as { counts: unknown }).counts,
      ),
      { images: reuse ? 0 : 1, videos: 1 },
    );
    for (const mediaId of reuse ? [SOURCE] : ['reference-image', GENERATED])
      assert.ok(
        fixture.requests.some(
          (request) =>
            request.rpcId === 'as29s' && request.payload[0] === mediaId,
        ),
      );
    assert.ok(
      !JSON.stringify(events).includes('/asb/'),
      'Temporary image URLs must not enter queue events',
    );
  });
}

test('an unconfirmed RPC image never falls back to a visible grid image', async (t) => {
  const fixture = await rpcFixture(t);
  await fixture.page.route('**/batchexecute?*', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: rpcImageEnvelope(
        new URL(route.request().url()).searchParams.get('rpcids')!,
        ['different-image'],
      ),
    }),
  );
  assert.equal(
    await fixture.page.locator(`#grid [data-media-id="${SOURCE}"]`).count(),
    1,
  );
  await assert.rejects(
    confirmImage(fixture.page, PROJECT, SOURCE, AbortSignal.timeout(500), true),
  );
  assert.deepEqual(
    await fixture.page.evaluate(
      () => (window as unknown as { counts: unknown }).counts,
    ),
    { images: 0, videos: 0 },
  );
});
