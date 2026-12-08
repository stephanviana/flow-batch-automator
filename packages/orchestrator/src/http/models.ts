import type { FastifyInstance } from 'fastify';
import {
  flowModelCatalogSchema,
  imageSelectionSchema,
  orderVideoModelSchema,
  type FlowModelCatalog,
} from '@flow-batch/protocol';
import type { LocalSessions } from '../security/local-session.js';

export interface ModelCatalogProvider {
  readModels?: () => Promise<FlowModelCatalog>;
}

export function registerModels(
  app: FastifyInstance,
  sessions: LocalSessions,
  provider: ModelCatalogProvider,
): void {
  app.get('/manage/models', async (request) => {
    sessions.require(request);
    if (!provider.readModels)
      return {
        source: 'unavailable',
        images: [],
        videos: [],
        message:
          'Conecte o painel pelo aplicativo desktop para consultar os modelos ativos do Flow.',
      };
    try {
      const catalog = flowModelCatalogSchema.parse(await provider.readModels());
      const options = (
        kind: 'image' | 'video',
      ): { id: string; label: string }[] =>
        catalog.models
          .filter((family) => family.kind === kind && family.available)
          .flatMap((family) =>
            family.usages
              .filter(
                (usage) =>
                  (kind === 'image'
                    ? imageSelectionSchema
                    : orderVideoModelSchema
                  ).safeParse(usage.id).success,
              )
              .map((usage) => ({ id: usage.id, label: family.displayName })),
          );
      return {
        source: 'flow-rpc',
        checkedAt: Date.now(),
        images: options('image'),
        videos: options('video'),
        message: 'Modelos ativos consultados no Flow.',
      };
    } catch {
      return {
        source: 'unavailable',
        images: [],
        videos: [],
        message:
          'Não foi possível consultar os modelos ativos. Confira a conexão com o Flow e atualize novamente quando o navegador estiver livre.',
      };
    }
  });
}
