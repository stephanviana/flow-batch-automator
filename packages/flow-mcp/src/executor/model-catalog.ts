import type { Page } from 'playwright-core';
import type { FlowModelCatalog, FlowModelFamily } from '@flow-batch/protocol';
import { projectFromUrl } from '../contracts.js';
import { readBrowserRpc } from './rpc.js';
import { ExecutionError } from './errors.js';

const cache = new WeakMap<
  Page,
  { projectId: string; at: number; catalog: FlowModelCatalog }
>();
const CATALOG_TTL_MS = 600_000;

export async function readModelCatalog(
  page: Page,
  signal: AbortSignal,
  fresh = false,
): Promise<FlowModelCatalog> {
  const projectId = projectFromUrl(page.url()) ?? '';
  const previous = cache.get(page);
  if (
    !fresh &&
    previous?.projectId === projectId &&
    Date.now() - previous.at < CATALOG_TTL_MS
  )
    return previous.catalog;
  const result = await readBrowserRpc(
    page,
    { rpcId: 'HTrJv', projectId, payload: [], timeoutMs: 15_000 },
    signal,
  );
  if (!result.modelCatalog)
    throw new ExecutionError(
      'flow_model_catalog_invalid',
      'O Flow não confirmou o catálogo de modelos.',
      true,
    );
  cache.set(page, { projectId, at: Date.now(), catalog: result.modelCatalog });
  return result.modelCatalog;
}

export function catalogModel(
  catalog: FlowModelCatalog,
  kind: FlowModelFamily['kind'],
  usageId: string,
): FlowModelFamily {
  const matches = catalog.models.filter(
    (family) =>
      family.kind === kind &&
      family.usages.some((usage) => usage.id === usageId),
  );
  if (matches.length !== 1 || !matches[0]!.available)
    throw new ExecutionError(
      'flow_model_unavailable',
      `O modelo registrado ${usageId} não está disponível no catálogo do Flow. Confira os modelos antes de autorizar outra tentativa.`,
      true,
    );
  return matches[0]!;
}

export async function generationModelName(
  page: Page,
  kind: FlowModelFamily['kind'],
  fallback: string,
  usageId?: string,
  signal = new AbortController().signal,
): Promise<string> {
  if (!usageId) return fallback;
  const hasMetadata = await page.evaluate(
    () =>
      typeof (window as unknown as { WIZ_global_data?: { SNlM0e?: unknown } })
        .WIZ_global_data?.SNlM0e === 'string',
  );
  // Older captured sessions without RPC metadata retain their UI contract.
  if (!hasMetadata) return fallback;
  return catalogModel(await readModelCatalog(page, signal), kind, usageId)
    .displayName;
}
