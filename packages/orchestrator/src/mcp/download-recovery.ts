import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/server';
import { downloadRecoveryApprovalSchema } from '@flow-batch/protocol';
import type { AgentApi } from '../agent-client/http.js';
import { result } from './result.js';

export function registerDownloadRecoveryTools(
  server: McpServer,
  api: AgentApi,
): void {
  server.registerTool(
    'flow_authorize_download_recovery',
    {
      description:
        'Autoriza recuperar exclusivamente o download de um vídeo já enviado pelo navegador em take incerto, após pedido explícito no chat. Não gera mídia, não cria tentativa e não retoma a fila. Execute o recoveryId retornado com flow_browser_recover_download; depois consulte o pedido e retome a fila somente se o usuário pediu.',
      inputSchema: downloadRecoveryApprovalSchema.extend({ taskId: z.uuid() }),
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    ({ taskId, ...input }) =>
      result(() => api(`/manage/takes/${taskId}/download-recovery`, input)),
  );
  server.registerTool(
    'flow_download_recovery_status',
    {
      description:
        'Consulta a recuperação do download sem iniciar, repetir ou gerar mídia.',
      inputSchema: z.object({ recoveryId: z.uuid() }),
      annotations: { readOnlyHint: true },
    },
    ({ recoveryId }) =>
      result(() => api(`/manage/download-recoveries/${recoveryId}`)),
  );
}
