import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBrowserRpc } from '../src/executor/rpc.js';
import {
  executeRpcInPage,
  type PageRpcInput,
} from '../src/executor/rpc-page.js';
import { rpcFixture } from './rpc-fixture.js';
import { PROJECT, SOURCE } from './generation-fixture.js';

const imageRequest = {
  rpcId: 'Zzl0ze' as const,
  projectId: PROJECT,
  mediaKind: 'image' as const,
  sourceMediaId: SOURCE,
  payload: [`projects/${PROJECT}`, null, null, null, [1]],
};

test('hybrid RPC transport only reads existing images and leaves verification to the page', async (t) => {
  const f = await rpcFixture(t);
  await f.page.evaluate(() =>
    Object.defineProperty(window, 'grecaptcha', {
      get() {
        throw new Error('Read-only transport must not access verification');
      },
    }),
  );
  const found = await readBrowserRpc(
    f.page,
    imageRequest,
    new AbortController().signal,
  );
  assert.equal(found.mediaId, SOURCE);
  assert.equal(f.requests.length, 1);
  assert.equal(f.requests[0]!.rpcId, 'Zzl0ze');
});

test('upload, image, video and project-creation RPCs are rejected before any request', async (t) => {
  const f = await rpcFixture(t);
  for (const rpcId of ['maseQ', 'ogiZ0b', 'eb1hJf', 'jHPbke']) {
    const reply = await f.page.evaluate(executeRpcInPage, {
      request: { ...imageRequest, rpcId },
      abortKey: '__fixture_read',
    } as unknown as PageRpcInput);
    assert.deepEqual(reply, {
      ok: false,
      code: 'flow_rpc_read_only',
      sent: false,
    });
  }
  const reply = await f.page.evaluate(executeRpcInPage, {
    request: { ...imageRequest, captchaAction: 'IMAGE_GENERATION' },
    abortKey: '__fixture_read',
  } as unknown as PageRpcInput);
  assert.deepEqual(reply, {
    ok: false,
    code: 'flow_rpc_read_only',
    sent: false,
  });
  assert.equal(f.requests.length, 0);
});

test('read transport rejects responses that echo session metadata', async (t) => {
  const f = await rpcFixture(t);
  await f.page.route('**/batchexecute?**', (route) =>
    route.fulfill({ body: 'SYNTHETIC_PRIVATE_AT' }),
  );
  await assert.rejects(
    readBrowserRpc(f.page, imageRequest, new AbortController().signal),
    { code: 'flow_response_sensitive' },
  );
});

test('cancelling a read aborts the pending request and preserves a reusable page', async (t) => {
  const f = await rpcFixture(t);
  const controller = new AbortController();
  let reached: () => void = () => {};
  const started = new Promise<void>((resolve) => {
    reached = resolve;
  });
  await f.page.route('**/batchexecute?**', async (route) => {
    reached();
    await new Promise<void>((resolve) =>
      controller.signal.addEventListener('abort', () => resolve(), {
        once: true,
      }),
    );
    await route.abort().catch(() => {});
  });
  const pending = readBrowserRpc(f.page, imageRequest, controller.signal);
  await started;
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
  assert.equal(await f.page.evaluate(() => 1), 1);
});
