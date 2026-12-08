import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { pendingFixture } from './dispatch-recovery-support.js';
import { DispatchClosure } from '../src/orders/dispatch-closure.js';
import { ClientStore } from '../src/persistence/clients.js';
import { DispatchStore } from '../src/persistence/dispatch.js';
import { BatchStore } from '../src/persistence/batches.js';
import { QueueDatabase } from '../src/queue/database.js';
import { QueueRepository } from '../src/queue/repository.js';
import { flowInput } from './flow-support.js';

test('an authenticated closure removes only the reviewed pending group without creating a project or changing its command', async (t) => {
  const { f, recovery, order, commandId, batchId, headers } =
    await pendingFixture(t);
  const review = recovery.review(order.number, commandId);
  assert.equal(review.canClose, true);
  const store = new DispatchStore(f.database);
  const original = store.list(review.clientId)[0]!.command;
  const other = { ...original, id: randomUUID() };
  store.register(review.clientId, other);
  const before = f.database
    .prepare('SELECT * FROM dispatch_commands WHERE id=?')
    .get(commandId);
  const payload = {
    reviewHash: review.reviewHash,
    preparationHash: review.preparationHash,
  };
  const url = `/manage/orders/${order.number}/dispatches/${commandId}/close`;
  assert.equal(
    (await f.app.inject({ method: 'POST', url, payload })).statusCode,
    403,
  );
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await f.app.inject({
      method: 'POST',
      url,
      headers,
      payload,
    });
    assert.equal(response.statusCode, 200, response.body);
  }
  assert.deepEqual(
    f.database
      .prepare('SELECT * FROM dispatch_commands WHERE id=?')
      .get(commandId),
    before,
  );
  assert.deepEqual(
    store.list(review.clientId).map(({ command }) => command.id),
    [other.id],
  );
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM flow_batches').get()!.n,
    0,
  );
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM queue_tasks').get()!.n,
    0,
  );
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM dispatch_closures').get()!.n,
    1,
  );
  assert.equal(recovery.review(order.number, commandId).canClose, false);
  assert.throws(
    () =>
      store.update(review.clientId, commandId, 'blocked', 'Late worker reply'),
    /resolved/,
  );
  assert.deepEqual(
    f.database
      .prepare('SELECT * FROM dispatch_commands WHERE id=?')
      .get(commandId),
    before,
  );
  assert.throws(
    () =>
      new BatchStore(f.database).action(review.clientId, {
        action: 'prepare',
        draft: { id: batchId, name: 'Stale worker', mode: 'new-project' },
      }),
    /encerrado/,
  );
  const take = flowInput();
  take.flow.batchId = batchId;
  assert.throws(
    () =>
      new QueueRepository(new QueueDatabase(f.database)).enqueue(
        review.clientId,
        randomUUID(),
        [take],
      ),
    /encerrado/,
  );
});

test('closing a prepared but unclaimed draft prevents a stale worker from claiming or attaching a project', async (t) => {
  const { f, repository, recovery, order, commandId, batchId } =
    await pendingFixture(t);
  const initial = recovery.review(order.number, commandId);
  const batches = new BatchStore(f.database);
  batches.action(initial.clientId, {
    action: 'prepare',
    draft: { id: batchId, name: 'Draft', mode: 'new-project' },
  });
  const closure = new DispatchClosure(repository, new ClientStore(f.database));
  assert.throws(
    () =>
      closure.close(order.number, commandId, {
        reviewHash: initial.reviewHash,
        preparationHash: initial.preparationHash!,
      }),
    /mudou/,
  );
  const review = recovery.review(order.number, commandId);
  assert.equal(review.canClose, true);
  closure.close(order.number, commandId, {
    reviewHash: review.reviewHash,
    preparationHash: review.preparationHash!,
  });
  assert.throws(
    () =>
      batches.action(review.clientId, {
        action: 'claim',
        id: batchId,
        expectedRevision: 0,
      }),
    /encerrado/,
  );
  assert.throws(
    () =>
      batches.action(review.clientId, {
        action: 'attach',
        id: batchId,
        expectedRevision: 0,
        projectId: randomUUID(),
      }),
    /encerrado/,
  );
  assert.equal(batches.get(review.clientId, batchId).status, 'draft');
});

test('a claim invalidates the closure review and pending groups with project activity cannot be closed', async (t) => {
  const { f, repository, recovery, order, commandId, batchId } =
    await pendingFixture(t);
  const clientId = recovery.review(order.number, commandId).clientId;
  const batches = new BatchStore(f.database);
  batches.action(clientId, {
    action: 'prepare',
    draft: { id: batchId, name: 'Draft', mode: 'new-project' },
  });
  const before = recovery.review(order.number, commandId);
  const claimed = batches.action(clientId, {
    action: 'claim',
    id: batchId,
    expectedRevision: 0,
  });
  const closure = new DispatchClosure(repository, new ClientStore(f.database));
  assert.throws(
    () =>
      closure.close(order.number, commandId, {
        reviewHash: before.reviewHash,
        preparationHash: before.preparationHash!,
      }),
    /mudou/,
  );
  for (const outcome of [
    'creating',
    'uncertain',
    'ready',
    'not-created',
  ] as const) {
    if (outcome !== 'creating') {
      // Separate synthetic states verify that no project receipt or previous claim is discarded.
      f.database
        .prepare('UPDATE flow_batches SET status=?,project_id=? WHERE id=?')
        .run(
          outcome === 'not-created' ? 'draft' : outcome,
          outcome === 'ready' ? randomUUID() : null,
          batchId,
        );
    }
    const review = recovery.review(order.number, commandId);
    assert.equal(review.canClose, false, outcome);
    assert.throws(
      () =>
        closure.close(order.number, commandId, {
          reviewHash: review.reviewHash,
          preparationHash: review.preparationHash!,
        }),
      /projeto/,
    );
  }
  assert.ok(claimed.attemptId);
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM dispatch_closures').get()!.n,
    0,
  );
});

test('a dispatched group can close only after all existing takes are terminal, preserving cancellations', async (t) => {
  const { f, repository, recovery, order, commandId, batchId } =
    await pendingFixture(t);
  const clientId = recovery.review(order.number, commandId).clientId;
  const batches = new BatchStore(f.database);
  batches.action(clientId, {
    action: 'prepare',
    draft: { id: batchId, name: 'Ready', mode: 'existing-project' },
  });
  const projectId = randomUUID();
  batches.action(clientId, {
    action: 'attach',
    id: batchId,
    expectedRevision: 0,
    projectId,
  });
  const take = flowInput();
  take.flow.batchId = batchId;
  take.flow.projectId = projectId;
  const queue = new QueueRepository(new QueueDatabase(f.database));
  const [task] = queue.enqueue(clientId, randomUUID(), [take]);
  new DispatchStore(f.database).update(
    clientId,
    commandId,
    'queued',
    'Registered',
  );
  assert.equal(recovery.review(order.number, commandId).canClose, false);
  f.database
    .prepare(
      "UPDATE queue_tasks SET state='uncertain',revision=revision+1 WHERE id=?",
    )
    .run(task!.id);
  assert.equal(recovery.review(order.number, commandId).canClose, false);
  f.database
    .prepare(
      "UPDATE queue_tasks SET state='cancelled',revision=revision+1 WHERE id=?",
    )
    .run(task!.id);
  const review = recovery.review(order.number, commandId);
  assert.equal(review.canClose, true);
  const before = f.database
    .prepare('SELECT * FROM queue_tasks WHERE id=?')
    .get(task!.id);
  new DispatchClosure(repository, new ClientStore(f.database)).close(
    order.number,
    commandId,
    {
      reviewHash: review.reviewHash,
      preparationHash: review.preparationHash!,
    },
  );
  assert.deepEqual(
    f.database.prepare('SELECT * FROM queue_tasks WHERE id=?').get(task!.id),
    before,
  );
});
