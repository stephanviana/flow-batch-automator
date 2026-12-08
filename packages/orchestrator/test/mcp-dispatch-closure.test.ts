import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import type { AgentApi } from '../src/agent-client/http.js';
import { createMcpServer } from '../src/mcp/server.js';
import { pendingFixture } from './dispatch-recovery-support.js';

test('MCP reviews and closes a pending dispatch through the authenticated API only with chat authorization', async (t) => {
  const { f, order, commandId, headers } = await pendingFixture(t);
  const api = (async (url: string, body?: unknown) => {
    const response = await f.app.inject({
      method: body === undefined ? 'GET' : 'POST',
      url,
      headers,
      ...(body === undefined
        ? {}
        : {
            payload: JSON.stringify(body),
            headers: { ...headers, 'content-type': 'application/json' },
          }),
    });
    assert.equal(response.statusCode, 200, response.body);
    return response.json();
  }) as AgentApi;
  const server = createMcpServer(api, f.config.materialsDirectory);
  const client = new Client({
    name: 'dispatch-closure-fixture',
    version: '1.0.0',
  });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  t.after(async () => {
    await client.close();
    await server.close();
  });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  const reviewReply = await client.callTool({
    name: 'flow_review_dispatch',
    arguments: { number: order.number, dispatchId: commandId },
  });
  const entry = reviewReply.content?.[0];
  assert.ok(entry?.type === 'text');
  const review = JSON.parse(entry.text as string) as {
    canClose: boolean;
    reviewHash: string;
    preparationHash: string;
  };
  assert.equal(review.canClose, true);
  const argumentsWithoutAuthorization = {
    order: order.id,
    dispatchId: commandId,
    reviewHash: review.reviewHash,
    preparationHash: review.preparationHash,
  };
  const unauthorized = await client.callTool({
    name: 'flow_close_dispatch',
    arguments: argumentsWithoutAuthorization,
  });
  assert.equal(unauthorized.isError, true);
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM dispatch_closures').get()!.n,
    0,
  );
  const closed = await client.callTool({
    name: 'flow_close_dispatch',
    arguments: { ...argumentsWithoutAuthorization, userAuthorized: true },
  });
  assert.ok(!closed.isError, JSON.stringify(closed));
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM dispatch_closures').get()!.n,
    1,
  );
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM queue_tasks').get()!.n,
    0,
  );
});
