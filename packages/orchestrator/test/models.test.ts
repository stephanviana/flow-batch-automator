import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixture, management } from './support.js';

test('panel model catalog is session-protected, filters unavailable and unsupported usages, and never queues work', async (t) => {
  let reads = 0;
  const f = await fixture(t, {
    readModels: async () => {
      reads++;
      return {
        models: [
          {
            kind: 'image',
            id: 'old',
            displayName: 'Nano Banana Pro',
            available: false,
            aliases: [],
            usages: [{ id: 'GEM_PIX_2' }],
          },
          {
            kind: 'image',
            id: 'current',
            displayName: 'Nano Banana 3',
            available: true,
            aliases: [],
            usages: [{ id: 'BELUGA_THINKING_MED' }],
          },
          {
            kind: 'image',
            id: 'upscale',
            displayName: '4K',
            available: true,
            aliases: [],
            usages: [{ id: 'GEM_PIX_2_UPSAMPLE_4K' }],
          },
          {
            kind: 'video',
            id: 'omni',
            displayName: 'Omni 1.2 Flash',
            available: true,
            aliases: [],
            usages: [{ id: 'macaron_cookie_i2v_8s', duration: 8 }],
          },
        ],
      };
    },
  });
  assert.equal(
    (
      await f.app.inject({
        url: '/manage/models',
        headers: { host: f.headers.host },
      })
    ).statusCode,
    403,
  );
  assert.equal(reads, 0);
  const response = await f.app.inject({
    url: '/manage/models',
    headers: await management(f),
  });
  assert.equal(response.statusCode, 200, response.body);
  const catalog = response.json();
  assert.equal(catalog.source, 'flow-rpc');
  assert.deepEqual(catalog.images, [
    { id: 'BELUGA_THINKING_MED', label: 'Nano Banana 3' },
  ]);
  assert.deepEqual(catalog.videos, [
    { id: 'macaron_cookie_i2v_8s', label: 'Omni 1.2 Flash' },
  ]);
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM queue_tasks').get()!.n,
    0,
  );
});

test('disconnected model provider reports unconfirmed availability without leaking diagnostics', async (t) => {
  const f = await fixture(t, {
    readModels: async () => {
      throw new Error('SENSITIVE_SESSION_METADATA');
    },
  });
  const response = await f.app.inject({
    url: '/manage/models',
    headers: await management(f),
  });
  assert.equal(response.json().source, 'unavailable');
  assert.doesNotMatch(response.body, /SENSITIVE_SESSION_METADATA/);
});
