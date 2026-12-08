import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { flowResultSchema } from '@flow-batch/protocol';
import { pendingFixture } from './dispatch-recovery-support.js';
import { DispatchClosure } from '../src/orders/dispatch-closure.js';
import { ClientStore } from '../src/persistence/clients.js';
import { BatchStore } from '../src/persistence/batches.js';
import { DispatchStore } from '../src/persistence/dispatch.js';
import { QueueDatabase } from '../src/queue/database.js';
import { QueueRepository } from '../src/queue/repository.js';
import { flowInput } from './flow-support.js';

test('monitoring excludes cancelled groups from pending counts and finishes only retained downloads', async (t) => {
  const { f, repository, recovery, order, commandId, batchId, headers } =
    await pendingFixture(t, 7);
  const clientId = recovery.review(order.number, commandId).clientId;
  const commands = new DispatchStore(f.database).list(clientId);
  assert.equal(commands.length, 2);
  const other = commands.find((entry) => entry.command.id !== commandId)!;
  const otherBatch = String(
    f.database
      .prepare('SELECT batch_id FROM order_dispatches WHERE dispatch_id=?')
      .get(other.command.id)!.batch_id,
  );
  const batches = new BatchStore(f.database);
  const projectId = randomUUID();
  batches.action(clientId, {
    action: 'prepare',
    draft: { id: batchId, name: 'Closing group', mode: 'existing-project' },
  });
  batches.action(clientId, {
    action: 'attach',
    id: batchId,
    expectedRevision: 0,
    projectId,
  });
  const input = flowInput();
  input.flow.batchId = batchId;
  input.flow.projectId = projectId;
  const queue = new QueueRepository(new QueueDatabase(f.database));
  const [failed] = queue.enqueue(clientId, randomUUID(), [input]);
  new DispatchStore(f.database).update(
    clientId,
    commandId,
    'queued',
    'Synthetic registered group',
  );
  f.database
    .prepare(
      "UPDATE queue_tasks SET state='failed',revision=revision+1 WHERE id=?",
    )
    .run(failed!.id);
  const review = recovery.review(order.number, commandId);
  new DispatchClosure(repository, new ClientStore(f.database)).close(
    order.number,
    commandId,
    {
      reviewHash: review.reviewHash,
      preparationHash: review.preparationHash!,
    },
  );
  const executor = await f.app.inject({
    url: `/manage/executor?clientId=${clientId}`,
    headers,
  });
  assert.equal(executor.statusCode, 200, executor.body);
  assert.equal(executor.json().executor.pendingDispatches, 1);
  const monitorUrl = `/manage/orders/${order.id}/monitor`;
  const waiting = await f.app.inject({ url: monitorUrl, headers });
  assert.equal(waiting.json().expectedDownloads, 3);
  assert.equal(waiting.json().status, 'executor_disconnected');
  batches.action(clientId, {
    action: 'prepare',
    draft: { id: otherBatch, name: 'Retained group', mode: 'existing-project' },
  });
  const otherProject = randomUUID();
  batches.action(clientId, {
    action: 'attach',
    id: otherBatch,
    expectedRevision: 0,
    projectId: otherProject,
  });
  const inputs = Array.from({ length: 3 }, () => {
    const next = flowInput();
    next.flow.batchId = otherBatch;
    next.flow.projectId = otherProject;
    return next;
  });
  const tasks = queue.enqueue(clientId, randomUUID(), inputs);
  new DispatchStore(f.database).update(
    clientId,
    other.command.id,
    'queued',
    'Synthetic retained group',
  );
  for (const task of tasks) {
    const result = flowResultSchema.parse({
      simulated: false,
      outputFile: `FlowBatch/${task.id}/take.mp4`,
      downloadId: randomUUID(),
      imageMediaId: randomUUID(),
      videoMediaId: randomUUID(),
      operationId: randomUUID(),
      description: 'Synthetic download fixture',
    });
    // Stored synthetic results exercise monitoring; they do not perform a real generation.
    f.database
      .prepare(
        "UPDATE queue_tasks SET state='completed',result=?,revision=revision+1 WHERE id=?",
      )
      .run(JSON.stringify(result), task.id);
  }
  const complete = await f.app.inject({ url: monitorUrl, headers });
  assert.equal(complete.json().status, 'partially_completed', complete.body);
  assert.equal(complete.json().confirmedDownloads.length, 3);
  assert.equal(complete.json().counts.failed, 1);
  f.database
    .prepare('UPDATE queue_tasks SET result=NULL WHERE id=?')
    .run(tasks[0]!.id);
  const missing = await f.app.inject({ url: monitorUrl, headers });
  assert.equal(missing.json().status, 'needs_review');
  f.database
    .prepare("UPDATE queue_tasks SET state='uncertain' WHERE id=?")
    .run(tasks[0]!.id);
  const uncertain = await f.app.inject({ url: monitorUrl, headers });
  assert.equal(uncertain.json().status, 'needs_review');
});
