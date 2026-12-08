import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import { orderModelReplacementSchema } from '@flow-batch/protocol';
import type { AgentApi } from '../agent-client/http.js';
import type { ProductionOrder } from '../orders/repository.js';
import { result } from './result.js';

export function registerModelReplacementTool(
  server: McpServer,
  api: AgentApi,
): void {
  server.registerTool(
    'flow_replace_order_image_model',
    {
      description:
        'Substitui explicitamente o modelo de imagem de um pedido despachado, com fila pausada e nenhuma geração iniciada. Preserva preparação, entradas e tentativas anteriores; cria takes substitutos e uma versão autorizada dos despachos ainda intactos. Exige autorização no chat para o modelo e as quantidades do pedido. Não retoma a fila.',
      inputSchema: orderModelReplacementSchema.extend({
        number: z.number().int().positive(),
      }),
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    ({ number, ...input }) =>
      result(async () => {
        const { order } = await api<{ order: ProductionOrder }>(
          `/manage/orders/${number}`,
        );
        return api(
          `/manage/orders/${order.id}/image-model-replacements`,
          input,
        );
      }),
  );
}
