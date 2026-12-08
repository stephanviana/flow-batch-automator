import { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { result } from './result.js';
import { registerTakeRevisionTools } from './take-revisions.js';
import { registerDownloadRecoveryTools } from './download-recovery.js';
import { registerQueueTools } from './queue.js';
import { registerOrderMonitor } from './order-monitor.js';
import { registerModelReplacementTool } from './model-replacement.js';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import {
  instructionFileSchema,
  orderPublicationSchema,
} from '@flow-batch/protocol';
import {
  checkout,
  publishWorkspace,
  orderWorkspace,
} from '../agent-client/workspace.js';
import { requireContract, type AgentApi } from '../agent-client/http.js';
import type { ProductionOrder } from '../orders/repository.js';
import {
  ORDER_EXECUTION_POLICY,
  ORDER_MONITORING_POLICY,
  TAKE_REVISION_EXECUTION_POLICY,
} from '../agent-client/workflow.js';
import { orderExecution } from '../agent-client/execution.js';

const number = z.number().int().positive();
const hash = z.string().regex(/^[a-f0-9]{64}$/);
export function createMcpServer(api: AgentApi, workspace: string): McpServer {
  const server = new McpServer(
    { name: 'flow-batch', version: '0.6.0' },
    {
      instructions:
        'Operação local de vídeos verticais. Use flow_checkout para obter o pedido, todos os documentos aplicáveis e os materiais reais. Crie falas e prompts nos arquivos retornados e publique. O servidor valida a preparação e compila os prompts de animação. Não leia código do aplicativo. ' +
        ORDER_EXECUTION_POLICY +
        ' ' +
        TAKE_REVISION_EXECUTION_POLICY +
        ' O painel cria pedidos e importa materiais. Opere a fila pelo chat: use flow_queue_status e flow_order_diagnostics para consultar antes de agir. Pareamento e login do Chrome são manuais.',
    },
  );
  server.registerTool(
    'flow_list_orders',
    {
      description: 'Lista pedidos e estados, sem reservar ou gerar mídia.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    () => result(() => api('/manage/orders')),
  );
  server.registerTool(
    'flow_show_order',
    {
      description: 'Consulta pedido, preparação publicada e andamento.',
      inputSchema: z.object({ number }),
      annotations: { readOnlyHint: true },
    },
    ({ number }) => result(() => api(`/manage/orders/${number}`)),
  );
  server.registerTool(
    'flow_checkout',
    {
      description:
        'Reserva um pedido por 30 minutos; baixa materiais verificados e contexto da revisão da biblioteca. Leia todo o contexto e os materiais. Edite preparacao.json no caminho retornado. revise somente para revisar uma preparação ainda não despachada.',
      inputSchema: z.object({
        number,
        worker: z.string().min(1).max(80).default('agente-mcp'),
        revise: z.boolean().default(false),
      }),
    },
    ({ number, worker, revise }) =>
      result(() =>
        checkout(
          api,
          number,
          worker,
          resolve(workspace, String(number)),
          revise,
        ),
      ),
  );
  server.registerTool(
    'flow_renew',
    {
      description:
        'Renova uma reserva existente usando seu leaseId. Não cria nova preparação.',
      inputSchema: z.object({ orderId: z.uuid(), leaseId: z.uuid() }),
    },
    ({ orderId, leaseId }) =>
      result(() => api(`/manage/orders/${orderId}/heartbeat`, { leaseId })),
  );
  server.registerTool(
    'flow_publish',
    {
      description:
        'Valida a preparação e, com execute=true e userAuthorized=true, publica e despacha na mesma operação, consumindo créditos. Use esse fluxo quando o usuário pedir preparar um pedido. Para “apenas prepare” ou revisão, use execute=false. Envie preparation ou edite o preparacao.json da reserva. clientId é opcional quando há um único executor autorizado. ' +
        ORDER_MONITORING_POLICY,
      inputSchema: z.object({
        number,
        preparation: orderPublicationSchema.optional(),
        execute: z.boolean().default(false),
        userAuthorized: z.literal(true).optional(),
        clientId: z.uuid().optional(),
      }),
      annotations: { destructiveHint: true },
    },
    ({ number, preparation, execute, userAuthorized, clientId }) =>
      result(async () => {
        if (execute && !userAuthorized)
          throw new Error(
            'A execução exige um pedido direto do usuário no chat.',
          );
        const execution = execute
          ? await orderExecution(api, clientId)
          : undefined;
        await requireContract(api);
        const { order } = await api<{ order: ProductionOrder }>(
          `/manage/orders/${number}`,
        );
        if (!preparation)
          return publishWorkspace(
            api,
            orderWorkspace(resolve(workspace, String(number)), order),
            execution,
          );
        return api(`/manage/orders/${order.id}/prepare`, {
          ...preparation,
          ...(execution ? { execution } : {}),
        });
      }),
  );
  server.registerTool(
    'flow_read_material',
    {
      description:
        'Lê um material real pertencente ao pedido. Retorna imagem, texto ou documento/vídeo como recurso binário. A análise de MP4 depende das capacidades do agente; checkout também oferece o arquivo local.',
      inputSchema: z.object({ number, materialId: z.uuid() }),
      annotations: { readOnlyHint: true },
    },
    async ({ number, materialId }) => {
      try {
        const { order } = await api<{ order: ProductionOrder }>(
          `/manage/orders/${number}`,
        );
        const material = order.materials.find(
          (entry) => entry.id === materialId,
        );
        if (!material) throw new Error('Material não pertence ao pedido.');
        const bytes = await api(
          `/manage/materials/${materialId}`,
          undefined,
          true,
        );
        if (
          bytes.length !== material.size ||
          createHash('sha256').update(bytes).digest('hex') !== material.sha256
        )
          throw new Error('Material recebido difere do arquivo registrado.');
        if (material.mime.startsWith('image/'))
          return {
            content: [
              {
                type: 'image',
                mimeType: material.mime,
                data: bytes.toString('base64'),
              },
            ],
          };
        if (['text/plain', 'application/json'].includes(material.mime))
          return { content: [{ type: 'text', text: bytes.toString('utf8') }] };
        return {
          content: [
            {
              type: 'resource',
              resource: {
                uri: `flow://materials/${materialId}`,
                mimeType: material.mime,
                blob: bytes.toString('base64'),
              },
            },
          ],
        };
      } catch (error) {
        return result(async () => {
          throw error;
        });
      }
    },
  );
  server.registerTool(
    'flow_approve',
    {
      description:
        'Consome créditos para executar uma preparação já publicada quando o usuário pedir sua execução no chat. Exige somente o número e userAuthorized=true, sem hash. Para preparar e executar um novo pedido, prefira flow_publish com execute=true. clientId é opcional quando há um único executor autorizado. ' +
        ORDER_MONITORING_POLICY,
      inputSchema: z.object({
        number,
        clientId: z.uuid().optional(),
        userAuthorized: z.literal(true),
      }),
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    ({ number, clientId }) =>
      result(async () => {
        await requireContract(api);
        const execution = await orderExecution(api, clientId);
        const { order } = await api<{ order: ProductionOrder }>(
          `/manage/orders/${number}`,
        );
        return api(`/manage/orders/${order.id}/approve`, {
          approve: true,
          clientId: execution.clientId,
        });
      }),
  );
  server.registerTool(
    'flow_status',
    {
      description:
        'Consulta extensões autorizadas, conexão e contrato da aplicação.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    () =>
      result(async () => ({
        runtime: await api('/manage/agent/capabilities'),
        connection: await api('/manage/status'),
      })),
  );
  server.registerTool(
    'flow_library_status',
    {
      description:
        'Consulta a pasta local de instruções, a última captura e arquivos ausentes.',
      inputSchema: z.object({}),
      annotations: { readOnlyHint: true },
    },
    () => result(() => api('/manage/library')),
  );
  server.registerTool(
    'flow_library_read',
    {
      description:
        'Lê uma instrução da pasta local; sem path, usa o arquivo principal do layout ativo (base.md no modular). Na preparação, informe revision para ler a captura da reserva.',
      inputSchema: z.object({
        path: instructionFileSchema.optional(),
        revision: hash.optional(),
      }),
      annotations: { readOnlyHint: true },
    },
    (input) => result(() => api('/manage/library/file', input)),
  );
  server.registerTool(
    'flow_library_save',
    {
      description:
        'Atualiza um arquivo de instruções quando o usuário pedir manutenção. Novas reservas capturam as alterações automaticamente; reservas existentes preservam sua captura.',
      inputSchema: z.object({
        path: instructionFileSchema.optional(),
        text: z.string().max(8_388_608),
        expectedDraftHash: hash,
      }),
    },
    (input) => result(() => api('/manage/library/save', input)),
  );
  server.registerTool(
    'flow_review_dispatch',
    {
      description:
        'Revisa um despacho bloqueado sem reenviar. Mostra o grupo, o hash da preparação, os custos máximos e se há prova de falha anterior à fila.',
      inputSchema: z.object({ number, dispatchId: z.uuid() }),
      annotations: { readOnlyHint: true },
    },
    ({ number, dispatchId }) =>
      result(() =>
        api(`/manage/orders/${number}/dispatches/${dispatchId}/review`),
      ),
  );
  server.registerTool(
    'flow_resume_dispatch',
    {
      description:
        'Pode consumir créditos. Use SOMENTE após apresentar flow_review_dispatch e obter autorização explícita do usuário no chat para o grupo e hashes. Retoma apenas um grupo comprovadamente não enviado; nunca repete takes existentes ou resultados incertos. ' +
        ORDER_MONITORING_POLICY,
      inputSchema: z.object({
        number,
        dispatchId: z.uuid(),
        reviewHash: hash,
        preparationHash: hash,
        userAuthorized: z.literal(true),
      }),
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    ({ number, dispatchId, ...input }) =>
      result(() =>
        api(`/manage/orders/${number}/dispatches/${dispatchId}/resume`, input),
      ),
  );
  server.registerResource(
    'biblioteca',
    'flow://library/status',
    {
      description: 'Estado e histórico da biblioteca criativa',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(await api('/manage/library')),
        },
      ],
    }),
  );
  registerTakeRevisionTools(server, api);
  registerDownloadRecoveryTools(server, api);
  registerQueueTools(server, api);
  registerOrderMonitor(server, api);
  registerModelReplacementTool(server, api);
  return server;
}
