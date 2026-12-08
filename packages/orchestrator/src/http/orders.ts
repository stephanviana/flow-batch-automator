import { OrderVisibility } from '../orders/visibility.js';
import { Readable } from 'node:stream';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { autoRetrySummary, updateAutoRetry } from '../orders/auto-retry.js';
import {
  orderSubmissionSchema,
  VIDEO_MATERIAL_LIMIT,
  orderDraftSchema,
  takeImageSourcesSchema,
} from '@flow-batch/protocol';
import type { LocalSessions } from '../security/local-session.js';
import type { ClientStore } from '../persistence/clients.js';
import type { OrderRepository } from '../orders/repository.js';
import type { MaterialFiles } from '../orders/material-files.js';
import { prepareOrder, variationPlan } from '../orders/preparation.js';
import { dispatchOrder } from '../orders/dispatch.js';
import { HttpError } from '../security/errors.js';
import type { LibraryBindings } from '../library/bindings.js';
import { localFormats } from '../library/formats.js';

export function registerOrders(
  app: FastifyInstance,
  sessions: LocalSessions,
  repository: OrderRepository,
  files: MaterialFiles,
  clients: ClientStore,
  bindings: LibraryBindings,
): void {
  app.addContentTypeParser(
    'application/octet-stream',
    (_request, payload, done): void => done(null, payload),
  );
  const id = (params: unknown): string =>
    z.object({ id: z.uuid() }).parse(params).id;
  app.get('/manage/orders', async (request) => {
    sessions.require(request);
    return { orders: repository.list() };
  });
  app.post('/manage/orders/clear', async (request) => {
    sessions.require(request);
    const { ids } = z
      .strictObject({ ids: z.array(z.uuid()).min(1).max(200) })
      .parse(request.body);
    return new OrderVisibility(repository).clear(ids);
  });
  app.get('/manage/orders/id/:id', async (request) => {
    sessions.require(request);
    const order = repository.get(id(request.params));
    return { order };
  });
  app.post('/manage/orders', { bodyLimit: 262144 }, async (request) => {
    sessions.require(request);
    const input = orderDraftSchema.parse(request.body);
    const definitions = localFormats(bindings.library.draft().files);
    for (const product of input.products)
      for (const group of product.groups) {
        const entry = definitions.find(
          (entry) => entry.definition.id === group.format,
        );
        if (!entry)
          throw new HttpError(
            409,
            `Formato não encontrado nas instruções locais: ${group.format}. Atualize os formatos.`,
          );
        if (
          group.imageSources &&
          JSON.stringify(takeImageSourcesSchema.parse(group.imageSources)) !==
            JSON.stringify(entry.definition.images)
        )
          throw new HttpError(
            409,
            `O mapa de imagens de ${group.format} mudou. Atualize os formatos.`,
          );
        if (entry.metadataPath && group.format !== 'clone')
          group.imageSources = entry.definition.images;
      }
    return repository.create(input);
  });
  app.get('/manage/orders/:number', async (request) => {
    sessions.require(request);
    const number = z.coerce
      .number()
      .int()
      .positive()
      .parse((request.params as { number: string }).number);
    const order = repository.get(number);
    return { order, variationPlan: await variationPlan(order) };
  });
  app.post('/manage/orders/:id/claim', async (request) => {
    sessions.require(request);
    const { worker, revise } = z
      .strictObject({
        worker: z.string().trim().min(1).max(80),
        revise: z.boolean().default(false),
      })
      .parse(request.body);
    const revision = bindings.capture(repository.get(id(request.params)));
    const lease = repository.claim(id(request.params), worker, revise);
    bindings.bind(lease.order.id, lease.leaseId, revision);
    return lease;
  });
  app.post('/manage/orders/:id/context', async (request) => {
    sessions.require(request);
    const { leaseId } = z
      .strictObject({ leaseId: z.uuid() })
      .parse(request.body);
    const order = repository.requireLease(id(request.params), leaseId);
    return bindings.context(order, leaseId);
  });
  app.post('/manage/orders/:id/heartbeat', async (request) => {
    sessions.require(request);
    const { leaseId } = z
      .strictObject({ leaseId: z.uuid() })
      .parse(request.body);
    return repository.heartbeat(id(request.params), leaseId);
  });
  app.post(
    '/manage/orders/:id/prepare',
    { bodyLimit: 8_388_608 },
    async (request) => {
      sessions.require(request);
      const { execution, ...input } = orderSubmissionSchema.parse(request.body),
        key = id(request.params);
      const authorize = (): void => {
        if (execution) {
          const client = clients.get(execution.clientId);
          if (!client) throw new HttpError(404, 'Extensão não encontrada.');
          clients.authorized(client.id, client.extensionId);
        }
      };
      authorize();
      const order = repository.get(key);
      if (order.archivedAt)
        throw new HttpError(409, 'Este pedido foi removido da lista.');
      if (order.state !== 'prepared' && !order.dispatches.length)
        repository.requireLease(key, input.leaseId);
      const revision = bindings.bind(key, input.leaseId);
      if (input.libraryRevision && input.libraryRevision !== revision.revision)
        throw new HttpError(
          409,
          'A preparação usa outra revisão da biblioteca. Consulte o contexto da reserva.',
        );
      const prepared = await prepareOrder(
        order,
        input,
        bindings.templates(
          revision,
          order.products.flatMap((product) =>
            product.groups.map((group) => group.format),
          ),
        ),
        bindings.formats(
          revision,
          order.products.flatMap((product) =>
            product.groups.map((group) => group.format),
          ),
        ),
      );
      prepared.library = {
        libraryId: revision.libraryId,
        revision: revision.revision,
      };
      const published = repository.publish(key, input.leaseId, prepared);
      return execution
        ? dispatchOrder(repository, key, execution.clientId, authorize)
        : published;
    },
  );
  app.post('/manage/orders/:id/approve', async (request) => {
    sessions.require(request);
    const input = z
      .strictObject({
        approve: z.literal(true),
        clientId: z.uuid(),
      })
      .parse(request.body);
    const client = clients.get(input.clientId);
    if (!client) throw new HttpError(404, 'Extensão não encontrada.');
    clients.authorized(client.id, client.extensionId);
    return dispatchOrder(repository, id(request.params), client.id, () => {
      clients.authorized(client.id, client.extensionId);
    });
  });
  app.post('/manage/orders/:id/cancel', async (request) => {
    sessions.require(request);
    return repository.cancel(id(request.params));
  });
  app.post('/manage/orders/:id/auto-retry', async (request) => {
    sessions.require(request);
    const input = z
      .strictObject({ requestId: z.uuid(), enabled: z.boolean() })
      .parse(request.body);
    return repository.transaction(() => {
      const order = repository.get(id(request.params));
      updateAutoRetry(
        repository.database,
        order,
        input.requestId,
        input.enabled,
      );
      return { autoRetry: autoRetrySummary(repository.database, order) };
    });
  });
  app.post(
    '/manage/materials',
    { bodyLimit: VIDEO_MATERIAL_LIMIT },
    async (request) => {
      sessions.require(request);
      const encoded = z
        .string()
        .max(1000)
        .parse(request.headers['x-flow-filename']);
      let name: string;
      try {
        name = decodeURIComponent(encoded);
      } catch {
        throw new HttpError(400, 'Nome de arquivo inválido.');
      }
      name = z
        .string()
        .trim()
        .min(1)
        .max(180)
        .refine((value) =>
          [...value].every(
            (character) =>
              character.charCodeAt(0) >= 32 && !'/\\'.includes(character),
          ),
        )
        .parse(name);
      if (!(request.body instanceof Readable))
        throw new HttpError(
          415,
          'Envie o arquivo como application/octet-stream.',
        );
      return files.import(request.body, name);
    },
  );
  app.get('/manage/materials/:id', async (request, reply) => {
    sessions.require(request);
    const { material, stream } = await files.read(id(request.params));
    reply
      .type(material.mime)
      .header('Content-Disposition', `attachment; filename="${material.id}"`);
    return stream;
  });
  app.get('/manage/cleanup', async (request) => {
    sessions.require(request);
    const materials = repository.materials.candidates();
    return {
      materials,
      bytes: materials.reduce((sum, material) => sum + material.size, 0),
    };
  });
  app.post('/manage/cleanup', async (request) => {
    sessions.require(request);
    const { ids } = z
      .strictObject({ ids: z.array(z.uuid()).max(1000) })
      .parse(request.body);
    return files.cleanup(ids);
  });
}
