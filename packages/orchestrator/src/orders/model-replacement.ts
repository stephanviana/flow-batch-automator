import { randomUUID } from 'node:crypto';
import {
  dispatchCommandSchema,
  taskInputSchema,
  type DispatchCommand,
  type OrderModelReplacement,
  type TaskSummary,
  type TaskInput,
} from '@flow-batch/protocol';
import { QueueDatabase, type TaskRecord } from '../queue/database.js';
import { QueueRepository } from '../queue/repository.js';
import { TaskSubstitutions } from '../queue/task-substitutions.js';
import { CURRENT_QUEUE_TASK } from '../queue/task-links.js';
import { HttpError } from '../security/errors.js';
import { contentHash, type OrderRepository } from './repository.js';

export interface ModelReplacementResult {
  id: string;
  imageModel: OrderModelReplacement['imageModel'];
  tasks: string[];
  pendingDispatches: string[];
  images: number;
  videos: number;
}
interface PendingRevision {
  command: DispatchCommand;
  previousHash: string;
}

export class OrderModelReplacements {
  private readonly queue: QueueDatabase;
  constructor(private readonly orders: OrderRepository) {
    this.queue = new QueueDatabase(orders.database);
  }

  replace(
    orderId: string,
    input: OrderModelReplacement,
  ): ModelReplacementResult {
    return this.orders.transaction(() => {
      const prior = this.previous(orderId, input);
      if (prior) return prior;
      const now = Date.now();
      const { clientId, originals, pending } = this.context(
        orderId,
        input,
        now,
      );
      const tasks = this.replaceTasks(
        originals,
        input,
        new TaskSubstitutions(this.queue),
        now,
      );
      const result = this.result(input, originals, tasks, pending);
      this.persist(orderId, clientId, input, result, pending, now);
      return result;
    });
  }

  private requireOrder(orderId: string, input: OrderModelReplacement): void {
    const order = this.orders.get(orderId);
    if (
      order.archivedAt ||
      order.state !== 'dispatched' ||
      order.preparationHash !== input.preparationHash ||
      order.materials.some((material) => !material.available)
    )
      throw new HttpError(
        409,
        'Confira o pedido despachado, sua preparação e os materiais antes de substituir o modelo.',
      );
  }

  private context(
    orderId: string,
    input: OrderModelReplacement,
    now: number,
  ): {
    clientId: string;
    originals: TaskRecord[];
    pending: PendingRevision[];
  } {
    this.requireOrder(orderId, input);
    const dispatches = this.orders.database
      .prepare(
        'SELECT c.*,d.batch_id FROM order_dispatches d JOIN dispatch_commands c ON c.id=d.dispatch_id WHERE d.order_id=? AND NOT EXISTS (SELECT 1 FROM dispatch_closures x WHERE x.dispatch_id=c.id)',
      )
      .all(orderId);
    const owners = [...new Set(dispatches.map((row) => String(row.client_id)))];
    if (owners.length !== 1)
      throw new HttpError(
        409,
        'A substituição exige um único executor autorizado.',
      );
    const clientId = owners[0]!;
    new TaskSubstitutions(this.queue).requireIdle(clientId);
    const originals = this.originals(orderId, clientId, input.imageModel);
    const pending = dispatches
      .filter((row) => row.state !== 'queued')
      .map((row) =>
        this.pending(
          String(row.id),
          String(row.batch_id),
          String(row.body),
          String(row.body_hash),
          input,
          now,
        ),
      );
    if (!originals.length && !pending.length)
      throw new HttpError(409, 'Nenhum take elegível para substituir.');
    return { clientId, originals, pending };
  }

  private result(
    input: OrderModelReplacement,
    originals: TaskRecord[],
    tasks: TaskSummary[],
    pending: PendingRevision[],
  ): ModelReplacementResult {
    const images = originals.filter(
      (record) =>
        record.input.executor === 'google-flow' &&
        !record.input.flow.imageSourceTaskKey,
    ).length;
    return {
      id: input.requestId,
      imageModel: input.imageModel,
      tasks: tasks.map((task) => task.id),
      pendingDispatches: pending.map((revision) => revision.command.id),
      images:
        images +
        pending.reduce(
          (sum, revision) =>
            sum + revision.command.authorization.imageGenerations,
          0,
        ),
      videos:
        tasks.length +
        pending.reduce(
          (sum, revision) =>
            sum + revision.command.authorization.videoGenerations,
          0,
        ),
    };
  }

  private persist(
    orderId: string,
    clientId: string,
    input: OrderModelReplacement,
    result: ModelReplacementResult,
    pending: PendingRevision[],
    now: number,
  ): void {
    this.orders.database
      .prepare(
        'INSERT INTO order_model_replacements(id,order_id,client_id,preparation_hash,image_model,authorized_at,result) VALUES(?,?,?,?,?,?,?)',
      )
      .run(
        input.requestId,
        orderId,
        clientId,
        input.preparationHash,
        input.imageModel,
        now,
        JSON.stringify(result),
      );
    for (const revision of pending)
      this.orders.database
        .prepare(
          'INSERT INTO dispatch_model_revisions(dispatch_id,request_id,previous_body_hash,body,body_hash) VALUES(?,?,?,?,?)',
        )
        .run(
          revision.command.id,
          input.requestId,
          revision.previousHash,
          JSON.stringify(revision.command),
          contentHash(revision.command),
        );
  }

  private previous(
    orderId: string,
    input: OrderModelReplacement,
  ): ModelReplacementResult | undefined {
    const row = this.orders.database
      .prepare('SELECT * FROM order_model_replacements WHERE id=?')
      .get(input.requestId);
    if (!row) return;
    if (
      row.order_id !== orderId ||
      row.preparation_hash !== input.preparationHash ||
      row.image_model !== input.imageModel
    )
      throw new HttpError(
        409,
        'O identificador de substituição já foi usado com outro pedido ou modelo.',
      );
    return JSON.parse(String(row.result)) as ModelReplacementResult;
  }

  private originals(
    orderId: string,
    clientId: string,
    model: string,
  ): TaskRecord[] {
    const rows = this.orders.database
      .prepare(
        `SELECT q.id FROM queue_tasks q JOIN order_dispatches d ON d.batch_id=q.batch_id WHERE d.order_id=? AND ${CURRENT_QUEUE_TASK} ORDER BY q.sequence`,
      )
      .all(orderId);
    return rows.map((row) => {
      const record = this.queue.task(String(row.id), clientId);
      const { summary, input } = record;
      const untouched =
        summary.state === 'queued' && summary.attemptCount === 0;
      const unavailable =
        summary.state === 'failed' &&
        summary.lastError?.code === 'flow_model_unavailable' &&
        summary.lastError.notSubmitted &&
        summary.safeToRetry;
      if (
        input.executor !== 'google-flow' ||
        input.flow.driver !== 'browser-ui' ||
        input.flow.imageModel === model ||
        (!untouched && !unavailable) ||
        summary.result ||
        this.queue.connection
          .prepare('SELECT 1 FROM queue_checkpoints WHERE task_id=? LIMIT 1')
          .get(summary.id)
      )
        throw new HttpError(
          409,
          'A substituição aceita somente takes sem geração enviada, pendentes ou com falha de modelo indisponível.',
        );
      return record;
    });
  }

  private pending(
    id: string,
    batchId: string,
    body: string,
    previousHash: string,
    input: OrderModelReplacement,
    now: number,
  ): PendingRevision {
    const row = this.orders.database
      .prepare('SELECT state,failure FROM dispatch_commands WHERE id=?')
      .get(id);
    if (
      row?.state !== 'pending' ||
      row.failure ||
      this.orders.database
        .prepare('SELECT 1 FROM flow_batches WHERE id=?')
        .get(batchId) ||
      this.orders.database
        .prepare('SELECT 1 FROM dispatch_model_revisions WHERE dispatch_id=?')
        .get(id)
    )
      throw new HttpError(
        409,
        'O despacho pendente precisa estar intacto e sem projeto iniciado para substituir seu modelo.',
      );
    const original = dispatchCommandSchema.parse(JSON.parse(body));
    if (
      original.manifest.tasks.some(
        (task) => task.imageModel === input.imageModel,
      )
    )
      throw new HttpError(409, 'O despacho já usa o modelo solicitado.');
    return {
      previousHash,
      command: dispatchCommandSchema.parse({
        ...original,
        manifest: {
          ...original.manifest,
          tasks: original.manifest.tasks.map((task) => ({
            ...task,
            imageModel: input.imageModel,
          })),
        },
        authorization: {
          ...original.authorization,
          approvedAt: now,
          expiresAt: now + 86_400_000,
        },
      }),
    };
  }

  private replacementInputs(
    originals: TaskRecord[],
    input: OrderModelReplacement,
    now: number,
  ): TaskInput[] {
    const keys = new Map(
      originals.map((record) => [record.input.taskKey, randomUUID()]),
    );
    return originals.map((record) => {
      if (record.input.executor !== 'google-flow')
        throw new HttpError(409, 'Take real necessário.');
      const source = record.input.flow.imageSourceTaskKey;
      if (source && !keys.has(source))
        throw new HttpError(
          409,
          'Todos os takes da imagem compartilhada precisam ser substituídos juntos.',
        );
      return taskInputSchema.parse({
        ...record.input,
        taskKey: keys.get(record.input.taskKey),
        flow: {
          ...record.input.flow,
          imageModel: input.imageModel,
          ...(source ? { imageSourceTaskKey: keys.get(source) } : {}),
          approval: { ...record.input.flow.approval, approvedAt: now },
        },
      });
    });
  }

  private replaceTasks(
    originals: TaskRecord[],
    input: OrderModelReplacement,
    substitutions: TaskSubstitutions,
    now: number,
  ): TaskSummary[] {
    if (!originals.length) return [];
    const replacements = new QueueRepository(this.queue).enqueueInTransaction(
      originals[0]!.clientId,
      input.requestId,
      this.replacementInputs(originals, input, now),
      now,
    );
    originals.forEach((original, index) =>
      this.link(original, replacements[index]!.id, input, substitutions, now),
    );
    return replacements;
  }

  private link(
    original: TaskRecord,
    replacementId: string,
    input: OrderModelReplacement,
    substitutions: TaskSubstitutions,
    now: number,
  ): void {
    if (original.summary.state === 'queued')
      this.queue.change(
        original,
        'cancelled',
        now,
        'operator-model-substitution',
      );
    substitutions.link(
      this.queue.task(original.summary.id, original.clientId),
      replacementId,
      input.requestId,
      {
        kind: 'image-model-replacement',
        imageModel: input.imageModel,
        userAuthorized: true,
      },
      now,
    );
  }
}
