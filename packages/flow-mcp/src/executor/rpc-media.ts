import { setTimeout as delay } from 'node:timers/promises';
import type { Page } from 'playwright-core';
import { type FlowRpcValue } from '@flow-batch/protocol';
import { readBrowserRpc } from './rpc.js';
import type { ReadRpcRequest } from './rpc-page.js';
import { ExecutionError } from './errors.js';

export interface RpcImage {
  mediaId: string;
  imageUrl?: string;
}

export async function readRpcImage(
  page: Page,
  projectId: string,
  mediaId: string,
  signal: AbortSignal,
): Promise<RpcImage | undefined> {
  const found = await readBrowserRpc(
    page,
    {
      rpcId: 'Zzl0ze',
      projectId,
      mediaKind: 'image',
      sourceMediaId: mediaId,
      payload: [`projects/${projectId}`, null, null, null, [1]],
    },
    signal,
  );
  if (
    !found.sourceFound ||
    found.mediaId?.toLowerCase() !== mediaId.toLowerCase() ||
    !found.operationId
  )
    return;
  const image = await readBrowserRpc(
    page,
    {
      rpcId: 'as29s',
      projectId,
      mediaId,
      operationId: found.operationId,
      mediaKind: 'image',
      payload: [mediaId],
    },
    signal,
  );
  // The listing supplies the selector's proxy thumbnail. The media read can
  // supply a different original-file URL for this same confirmed image.
  const imageUrl = found.imageUrl ?? image.imageUrl;
  if (
    image.imageAvailable === true &&
    image.mediaId?.toLowerCase() === mediaId.toLowerCase()
  )
    return {
      mediaId,
      ...(imageUrl ? { imageUrl } : {}),
    };
}

export async function confirmRpcImage(
  page: Page,
  projectId: string,
  mediaId: string,
  signal: AbortSignal,
): Promise<boolean> {
  return Boolean(await readRpcImage(page, projectId, mediaId, signal));
}

function readyVideo(
  value: FlowRpcValue,
): { mediaId: string; url: string } | undefined {
  if (value.outcomeCode === 4 && value.complaint === 'unsafe_generation')
    throw new ExecutionError(
      'flow_unsafe_generation',
      'O Flow recusou o conteúdo do take. Solicite revisão no chat.',
      false,
      true,
    );
  if (value.mediaId && value.videoUrl)
    return { mediaId: value.mediaId, url: value.videoUrl };
}

async function optionalVideoStatus(
  page: Page,
  request: ReadRpcRequest,
  signal: AbortSignal,
): Promise<FlowRpcValue | undefined> {
  try {
    return await readBrowserRpc(page, request, signal);
  } catch (error) {
    signal.throwIfAborted();
    // Polling may temporarily omit the operation or media. Consult the
    // project listing before deciding whether this already-sent video exists.
    if (
      error instanceof ExecutionError &&
      error.code === 'flow_response_invalid'
    )
      return;
    throw error;
  }
}

type VideoStatusContext = Pick<ReadRpcRequest, 'projectId' | 'operationId'> & {
  mediaKind: 'video';
};

async function readListedRpcVideo(
  page: Page,
  context: VideoStatusContext,
  knownMediaId: string | null | undefined,
  signal: AbortSignal,
): Promise<{ mediaId: string; url: string } | undefined> {
  const listing = await readBrowserRpc(
    page,
    {
      ...context,
      rpcId: 'Zzl0ze',
      payload: [`projects/${context.projectId}`, null, null, null, [1]],
    },
    signal,
  );
  // Status/listing URLs may still be unavailable on the CDN. Read the exact
  // media endpoint for a current download URL; never resubmit the generation.
  readyVideo(listing);
  const mediaId = listing.mediaId ?? knownMediaId;
  if (!mediaId) return;
  const media = await optionalVideoStatus(
    page,
    {
      ...context,
      rpcId: 'as29s',
      mediaId,
      payload: [mediaId],
    },
    signal,
  );
  return media && readyVideo(media);
}

export async function waitForRpcVideo(
  page: Page,
  projectId: string,
  operationId: string,
  signal: AbortSignal,
): Promise<{ mediaId: string; url: string }> {
  const context: VideoStatusContext = {
    projectId,
    operationId,
    mediaKind: 'video',
  };
  const deadline = Date.now() + 900000;
  while (Date.now() < deadline) {
    const video = await queryRpcVideo(page, context, signal);
    if (video) return video;
    await delay(3000, undefined, { signal });
  }
  throw new ExecutionError(
    'flow_video_timeout',
    'O vídeo enviado não foi confirmado. Confira o resultado no Flow antes de repetir.',
    false,
  );
}

// Read-only lookup bound to the already-confirmed project and operation.
export async function queryRpcVideo(
  page: Page,
  context: VideoStatusContext,
  signal: AbortSignal,
): Promise<{ mediaId: string; url: string } | undefined> {
  const operation = await optionalVideoStatus(
    page,
    {
      ...context,
      rpcId: 'jwpduf',
      payload: [null, null, [[context.operationId]]],
    },
    signal,
  );
  if (operation) readyVideo(operation);
  const listed = await readListedRpcVideo(
    page,
    context,
    operation?.mediaId,
    signal,
  );
  return listed;
}
