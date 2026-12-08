import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  readModelCatalog,
  catalogModel,
} from '../src/executor/model-catalog.js';
import {
  executeRpcInPage,
  type PageRpcInput,
} from '../src/executor/rpc-page.js';
import { rpcFixture } from './rpc-fixture.js';
import { PROJECT } from './generation-fixture.js';
import { applyGenerationSettings } from '../src/executor/settings.js';

test('model catalog reads only MODEL_CONFIG without DOM selectors or verification access', async (t) => {
  const f = await rpcFixture(t);
  await f.page.evaluate(() => {
    document.body.replaceChildren();
    Object.defineProperty(window, 'grecaptcha', {
      get() {
        throw new Error('Must not access verification');
      },
    });
  });
  const catalog = await readModelCatalog(f.page, new AbortController().signal);
  assert.equal(
    catalogModel(catalog, 'image', 'BELUGA_THINKING_MED').displayName,
    'Nano Banana 3',
  );
  assert.equal(
    catalogModel(catalog, 'video', 'veo_3_1_i2v_lite').displayName,
    'Veo 3.1 - Lite',
  );
  assert.deepEqual(
    f.requests.map((request) => ({
      rpcId: request.rpcId,
      payload: request.payload,
    })),
    [{ rpcId: 'HTrJv', payload: [] }],
  );
  await readModelCatalog(f.page, new AbortController().signal);
  assert.equal(f.requests.length, 1);
});

test('model selection follows the exact registered wire usage when the visible family name changes', async (t) => {
  const f = await rpcFixture(t);
  await f.page
    .locator('#models [role="menuitem"]')
    .filter({ hasText: 'Nano Banana Pro' })
    .evaluate((node) => (node.textContent = 'Future image name'));
  await f.page.route('**/batchexecute?**rpcids=HTrJv**', (route) => {
    const config: unknown[] = Array(6).fill(null);
    config[4] = [];
    config[5] = [['Future image name', [['GEM_PIX_2']], true, 'same_family']];
    return route.fulfill({
      body: JSON.stringify([['wrb.fr', 'HTrJv', JSON.stringify([config])]]),
    });
  });
  await applyGenerationSettings(f.page, {
    kind: 'image',
    model: 'Nano Banana Pro',
    modelKey: 'GEM_PIX_2',
    aspect: '9:16',
  });
  assert.equal(
    await f.page.locator('#model-trigger').textContent(),
    'Future image name',
  );
  assert.deepEqual(
    await f.page.evaluate(
      () => (globalThis as typeof globalThis & { counts: unknown }).counts,
    ),
    { images: 0, videos: 0 },
  );
});

test('catalog transport rejects nonempty requests and an unavailable model never selects a substitute', async (t) => {
  const f = await rpcFixture(t);
  const reply = await f.page.evaluate(executeRpcInPage, {
    request: { rpcId: 'HTrJv', projectId: PROJECT, payload: ['generate'] },
    abortKey: '__fixture_catalog',
  } as PageRpcInput);
  assert.equal(reply.ok, false);
  assert.equal(f.requests.length, 0);
  assert.throws(
    () =>
      catalogModel(
        {
          models: [
            {
              kind: 'image',
              id: 'old',
              displayName: 'Old model',
              available: false,
              aliases: [],
              usages: [{ id: 'GEM_PIX_2' }],
            },
          ],
        },
        'image',
        'GEM_PIX_2',
      ),
    { code: 'flow_model_unavailable' },
  );
});
