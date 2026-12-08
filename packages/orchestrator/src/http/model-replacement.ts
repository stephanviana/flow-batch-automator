import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { orderModelReplacementSchema } from '@flow-batch/protocol';
import type { LocalSessions } from '../security/local-session.js';
import type { OrderRepository } from '../orders/repository.js';
import { OrderModelReplacements } from '../orders/model-replacement.js';

export function registerModelReplacement(
  app: FastifyInstance,
  sessions: LocalSessions,
  orders: OrderRepository,
): void {
  const replacements = new OrderModelReplacements(orders);
  app.post('/manage/orders/:id/image-model-replacements', async (request) => {
    sessions.require(request);
    const { id } = z.strictObject({ id: z.uuid() }).parse(request.params);
    return replacements.replace(
      id,
      orderModelReplacementSchema.parse(request.body),
    );
  });
}
