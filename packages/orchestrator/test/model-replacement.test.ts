import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import {
  buildImportPlan,
  approveImport,
  dispatchCommandSchema,
  type OrderModelReplacement,
  type TaskSummary,
} from '@flow-batch/protocol';
import { fixture, pair, approve } from './support.js';
import { draft, image, publication } from './orders-support.js';
import { OrderRepository } from '../src/orders/repository.js';
import { MaterialFiles } from '../src/orders/material-files.js';
import { QueueDatabase } from '../src/queue/database.js';
import { QueueRepository } from '../src/queue/repository.js';
import { QueueMutations } from '../src/queue/mutations.js';
import { FlowImages } from '../src/queue/flow-images.js';
import { OrderModelReplacements } from '../src/orders/model-replacement.js';
import { DispatchStore } from '../src/persistence/dispatch.js';

type Setup = Awaited<ReturnType<typeof fixture>> & {
  orders: OrderRepository;
  queue: QueueDatabase;
  repository: QueueRepository;
  clientId: string;
  orderId: string;
  tasks: TaskSummary[];
  replacement: OrderModelReplacement;
  managementHeaders: Record<string, string>;
};
async function setup(t: TestContext): Promise<Setup> {
  const f = await fixture(t);
  const receipt = await pair(f);
  const headers = await approve(f, receipt);
  const orders = new OrderRepository(f.database);
  const material = await new MaterialFiles(
    f.config.materialsDirectory,
    orders.materials,
  ).import(Readable.from(image), 'product.png');
  const input = draft(material.id);
  input.imageModel = 'GEM_PIX_2';
  input.products.forEach(
    (product) =>
      (product.groups = [{ id: randomUUID(), format: 'factory', count: 1 }]),
  );
  orders.create(input);
  const lease = orders.claim(input.id, 'fixture');
  const response = await f.app.inject({
    method: 'POST',
    url: `/manage/orders/${input.id}/prepare`,
    headers,
    payload: await publication(lease.order, lease.leaseId),
  });
  assert.equal(response.statusCode, 200, response.body);
  const dispatched = await f.app.inject({
    method: 'POST',
    url: `/manage/orders/${input.id}/approve`,
    headers,
    payload: { approve: true, clientId: receipt.clientId },
  });
  assert.equal(dispatched.statusCode, 200, dispatched.body);
  const row = f.database
    .prepare(
      'SELECT c.body,d.batch_id FROM dispatch_commands c JOIN order_dispatches d ON d.dispatch_id=c.id WHERE d.order_id=? ORDER BY c.rowid LIMIT 1',
    )
    .get(input.id)!;
  const command = dispatchCommandSchema.parse(JSON.parse(String(row.body)));
  const now = Date.now(),
    projectId = randomUUID(),
    batchId = String(row.batch_id);
  f.database
    .prepare(
      "INSERT INTO flow_batches(id,client_id,name,mode,status,project_id,project_title,created_at,updated_at) VALUES(?,?,'Fixture','new-project','ready',?,'Fixture',?,?)",
    )
    .run(batchId, receipt.clientId, projectId, now, now);
  const plan = approveImport(
    buildImportPlan(
      command.manifest,
      {
        id: batchId,
        name: 'Fixture',
        mode: 'new-project',
        status: 'ready',
        projectId,
        projectTitle: 'Fixture',
        revision: 1,
        createdAt: now,
        updatedAt: now,
      },
      command.manifest.tasks.map(() => ({
        assetId: material.id,
        name: material.name,
        mime: 'image/png',
        bytes: material.size,
        sha256: material.sha256,
      })),
      command.manifest.tasks.map(() => randomUUID()),
      'browser-ui',
    ),
  );
  const queue = new QueueDatabase(f.database),
    repository = new QueueRepository(queue);
  const tasks = repository.enqueue(
    receipt.clientId,
    plan.requestId,
    plan.tasks,
  );
  new DispatchStore(f.database).update(
    receipt.clientId,
    command.id,
    'queued',
    'Fixture',
  );
  repository.control(receipt.clientId, true);
  const connectionId = randomUUID();
  const active = repository.claim(tasks[0]!.id, connectionId)!;
  new QueueMutations(queue).progress(receipt.clientId, connectionId, {
    type: 'queue-progress',
    taskId: tasks[0]!.id,
    attemptId: active.activeAttemptId!,
    state: 'failed',
    error: {
      code: 'flow_model_unavailable',
      message: 'Old model retired',
      retryable: false,
      notSubmitted: true,
    },
  });
  repository.control(receipt.clientId, false);
  const replacement: OrderModelReplacement = {
    requestId: randomUUID(),
    preparationHash: orders.get(input.id).preparationHash!,
    imageModel: 'BELUGA_THINKING_MED',
    userAuthorized: true,
  };
  return {
    ...f,
    orders,
    queue,
    repository,
    clientId: receipt.clientId,
    orderId: input.id,
    tasks,
    replacement,
    managementHeaders: headers,
  };
}

test('authorized model replacement preserves inputs, attempts, preparation and pending bodies while rebinding all shared images atomically', async (t) => {
  const f = await setup(t);
  const originalInputs = f.tasks.map((task) => f.queue.task(task.id).input);
  const before = f.orders.get(f.orderId).preparation;
  const dispatchBodies = f.database
    .prepare('SELECT id,body,body_hash FROM dispatch_commands ORDER BY rowid')
    .all();
  const response = await f.app.inject({
    method: 'POST',
    url: `/manage/orders/${f.orderId}/image-model-replacements`,
    headers: f.managementHeaders,
    payload: f.replacement,
  });
  assert.equal(response.statusCode, 200, response.body);
  const result = response.json();
  assert.equal(result.images, 4);
  assert.equal(result.videos, 6);
  assert.equal(result.tasks.length, 3);
  assert.equal(result.pendingDispatches.length, 1);
  assert.deepEqual(f.orders.get(f.orderId).preparation, before);
  assert.deepEqual(
    f.database
      .prepare('SELECT id,body,body_hash FROM dispatch_commands ORDER BY rowid')
      .all(),
    dispatchBodies,
  );
  f.tasks.forEach((task, index) =>
    assert.deepEqual(f.queue.task(task.id).input, originalInputs[index]),
  );
  assert.equal(f.queue.task(f.tasks[0]!.id).summary.state, 'failed');
  const updated = result.tasks.map((id: string) => f.queue.task(id));
  const body = updated[1]!,
    cta = updated[2]!;
  assert.equal(body.input.flow.imageModel, 'BELUGA_THINKING_MED');
  assert.equal(
    new FlowImages(f.database).sourceTake(f.clientId, cta.input)?.id,
    body.summary.id,
  );
  const pending = new DispatchStore(f.database)
    .list(f.clientId)
    .find((dispatch) => dispatch.state === 'pending')!;
  assert.ok(
    pending.command.manifest.tasks.every(
      (take) => take.imageModel === 'BELUGA_THINKING_MED',
    ),
  );
  assert.deepEqual(
    new OrderModelReplacements(f.orders).replace(f.orderId, f.replacement),
    result,
  );
  assert.equal(f.orders.get(f.orderId).counts.queued, 3);
  assert.equal(f.repository.operatorPaused(f.clientId), true);
});

test('model replacement refuses active queues, prior generation evidence and changed requests without partial replacement', async (t) => {
  const f = await setup(t),
    replacements = new OrderModelReplacements(f.orders);
  f.repository.control(f.clientId, true);
  assert.throws(() => replacements.replace(f.orderId, f.replacement), /Pause/);
  f.repository.control(f.clientId, false);
  assert.throws(
    () =>
      replacements.replace(f.orderId, {
        ...f.replacement,
        preparationHash: '0'.repeat(64),
      }),
    /preparação/,
  );
  f.database.prepare('UPDATE queue_tasks SET last_error=? WHERE id=?').run(
    JSON.stringify({
      code: 'flow_unusual_activity',
      notSubmitted: false,
      retryable: false,
      message: 'Review needed',
    }),
    f.tasks[0]!.id,
  );
  assert.throws(
    () => replacements.replace(f.orderId, f.replacement),
    /sem geração/,
  );
  assert.equal(
    f.database
      .prepare('SELECT COUNT(*) AS n FROM queue_task_substitutions')
      .get()!.n,
    0,
  );
  assert.equal(
    f.database
      .prepare('SELECT COUNT(*) AS n FROM dispatch_model_revisions')
      .get()!.n,
    0,
  );
});
