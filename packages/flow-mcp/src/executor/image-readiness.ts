import { setTimeout as delay } from 'node:timers/promises';
import type { Page } from 'playwright-core';
import { findExistingImage, listProjectAssets } from '../media.js';
import { ExecutionError } from './errors.js';
import { readRpcImage, type RpcImage } from './rpc-media.js';
import { waitForMedia } from './tiles.js';

// The URL lives only in this attempt, never in queue checkpoints or results.
export async function confirmImage(
  page: Page,
  projectId: string,
  mediaId: string,
  signal: AbortSignal,
  reused = false,
): Promise<RpcImage> {
  const deadline = Date.now() + (reused ? 30000 : 240000);
  const timeout = AbortSignal.timeout(deadline - Date.now());
  const boundedSignal = AbortSignal.any([signal, timeout]);
  try {
    while (!boundedSignal.aborted) {
      const image = await readRpcImage(page, projectId, mediaId, boundedSignal);
      if (image) return image;
      await delay(3000, undefined, { signal: boundedSignal });
    }
  } catch (error) {
    signal.throwIfAborted();
    if (
      error instanceof ExecutionError &&
      error.code === 'flow_session_missing'
    )
      return confirmLegacyImage(page, projectId, mediaId, signal, reused);
    if (!timeout.aborted) throw error;
  }
  signal.throwIfAborted();
  throw new ExecutionError(
    reused ? 'source_image_unavailable' : 'flow_media_timeout',
    'A imagem não foi confirmada no projeto. Confira o Flow antes de autorizar outra tentativa.',
    reused,
  );
}

async function confirmLegacyImage(
  page: Page,
  projectId: string,
  mediaId: string,
  signal: AbortSignal,
  reused: boolean,
): Promise<RpcImage> {
  // Compatibility for UI sessions that do not expose read-only RPC metadata.
  if (!reused) {
    await waitForMedia(page, mediaId, 'image', signal);
    return { mediaId };
  }
  const listing = await listProjectAssets(page, {
    projectId,
    limit: 200,
    maxScrolls: 40,
  });
  signal.throwIfAborted();
  if (findExistingImage(listing, mediaId)) return { mediaId };
  throw new ExecutionError(
    'source_image_unavailable',
    'A imagem autorizada não foi confirmada no projeto. Nenhuma imagem substituta será gerada.',
    true,
  );
}
