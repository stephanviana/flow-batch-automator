import type { FlowRpcRequest, FlowRpcValue } from './flow-response-types.js';
import { sameId, validId } from './flow-response-id.js';
import {
  complaint,
  generation,
  readyClip,
  videoRecord,
} from './flow-response-generation.js';

function nativeGeneration(
  records: unknown[][],
  request: FlowRpcRequest,
): FlowRpcValue | undefined {
  const target =
    request.rpcId === 'as29s' ? request.mediaId : request.operationId;
  if (request.rpcId !== 'eb1hJf' && !target) return;
  const candidates = records.filter(
    (record) =>
      generation(record, request.projectId) &&
      (!target || sameId(record[0], target)) &&
      (videoRecord(record) || complaint(record).outcomeCode === 4),
  );
  const record = candidates[0];
  if (!record || !candidates.every((row) => sameId(row[0], record[0]))) return;
  // Native Flow records contain [media, project, library asset, ...]. The
  // library asset in slot 2 is not a handle for as29s or a downloadable video.
  return {
    operationId: request.operationId ?? String(record[0]),
    mediaId: String(record[0]),
    ...complaint(record),
    ...(request.rpcId === 'eb1hJf' ? {} : readyClip(record)),
  };
}

function listedVideo(
  records: unknown[][],
  request: FlowRpcRequest,
): FlowRpcValue {
  if (!request.operationId) return { mediaId: null };
  const generated = nativeGeneration(records, request);
  if (generated) return generated;
  for (const record of records) {
    const metadata: unknown = record[3];
    if (
      !sameId(record[4], request.projectId) ||
      !Array.isArray(metadata) ||
      !validId(metadata[4]) ||
      metadata[2] === false
    )
      continue;
    const matches =
      sameId(metadata[4], request.operationId) ||
      (metadata[2] === true &&
        (sameId(record[0], request.operationId) ||
          sameId(metadata[5], request.operationId)));
    if (matches)
      return { operationId: request.operationId, mediaId: metadata[4] };
  }
  return { mediaId: null };
}

export function readNativeVideo(
  records: unknown[][],
  request: FlowRpcRequest,
): FlowRpcValue | undefined {
  if (request.rpcId === 'Zzl0ze') return listedVideo(records, request);
  if (['eb1hJf', 'jwpduf', 'as29s'].includes(request.rpcId))
    return nativeGeneration(records, request);
}
