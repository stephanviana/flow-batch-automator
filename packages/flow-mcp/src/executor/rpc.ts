import { randomUUID } from 'node:crypto';
import type { Page } from 'playwright-core';
import { readFlowPayload, type FlowRpcValue } from '@flow-batch/protocol';
import { requireProject, isFlowUrl } from '../contracts.js';
import { ExecutionError } from './errors.js';
import { decodeEnvelope } from './response.js';
import { executeRpcInPage, type ReadRpcRequest } from './rpc-page.js';
import { FLOW_RESPONSE_TIMEOUT_MS } from './timing.js';

export async function readBrowserRpc(
  page: Page,
  request: ReadRpcRequest,
  signal: AbortSignal,
): Promise<FlowRpcValue> {
  signal.throwIfAborted();
  if (request.rpcId === 'HTrJv') {
    if (!isFlowUrl(page.url()))
      throw new ExecutionError(
        'flow_project_changed',
        'Abra o Flow para consultar os modelos.',
        true,
      );
  } else requireProject(page.url(), request.projectId);
  const abortKey = `__flowRpcRead_${randomUUID().replaceAll('-', '')}`;
  const abort = (): void => {
    void page
      .evaluate((key) => {
        const controller: unknown = (
          window as unknown as Record<string, unknown>
        )[key];
        if (controller instanceof AbortController) controller.abort();
      }, abortKey)
      .catch(() => {});
  };
  signal.addEventListener('abort', abort, { once: true });
  try {
    signal.throwIfAborted();
    const reply = await page.evaluate(executeRpcInPage, {
      request: {
        ...request,
        timeoutMs: request.timeoutMs ?? FLOW_RESPONSE_TIMEOUT_MS,
      },
      abortKey,
    });
    signal.throwIfAborted();
    if (!reply.ok)
      throw new ExecutionError(
        reply.code,
        'A consulta ao Flow não foi confirmada. Confira o projeto.',
        true,
      );
    const parsed = readFlowPayload(
      request,
      decodeEnvelope(reply.body, request.rpcId),
    );
    if (!parsed.ok) throw new ExecutionError(parsed.code, parsed.message, true);
    return parsed.value;
  } catch (error) {
    if (error instanceof ExecutionError) throw error;
    signal.throwIfAborted();
    throw new ExecutionError(
      'flow_rpc_interrupted',
      'A consulta ao Flow foi interrompida.',
      true,
    );
  } finally {
    signal.removeEventListener('abort', abort);
  }
}
