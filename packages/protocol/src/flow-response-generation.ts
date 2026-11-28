import type { FlowRpcRequest, FlowRpcValue } from './flow-response-types.js';
import { cdnUrl, sameId, validId } from './flow-response-id.js';

export function complaint(
  record: unknown[],
): Pick<FlowRpcValue, 'outcomeCode' | 'complaint' | 'status'> {
  const detail: unknown = record[5];
  const block: unknown = Array.isArray(detail) ? detail[8] : null;
  const code: unknown = Array.isArray(block) ? block[0] : null;
  const marker: unknown = record[3];
  return {
    status:
      typeof marker === 'string' && /^[A-Za-z0-9_-]{0,80}$/.test(marker)
        ? marker
        : '',
    ...(typeof code === 'number' &&
    Number.isInteger(code) &&
    code >= 0 &&
    code <= 999
      ? {
          outcomeCode: code,
          ...(code === 4
            ? {
                complaint: JSON.stringify(block).includes(
                  'PUBLIC_ERROR_UNSAFE_GENERATION',
                )
                  ? ('unsafe_generation' as const)
                  : JSON.stringify(block).includes('Media not found.')
                    ? ('media_not_found' as const)
                    : ('other' as const),
              }
            : {}),
        }
      : {}),
  };
}
export function generation(record: unknown[], projectId: string): boolean {
  return (
    validId(record[0]) &&
    sameId(record[1], projectId) &&
    validId(record[2]) &&
    Array.isArray(record[5])
  );
}
export function videoRecord(record: unknown[]): boolean {
  return Array.isArray(record[7]) && Array.isArray(record[7][0]);
}
export function videoArm(record: unknown[]): unknown[] | undefined {
  const media: unknown = record[7];
  return Array.isArray(media) && Array.isArray(media[0])
    ? (media[0] as unknown[])
    : undefined;
}
export function readyClip(record: unknown[]): Pick<FlowRpcValue, 'videoUrl'> {
  const url = cdnUrl(videoArm(record)?.[8], 'video');
  return url ? { videoUrl: url } : {};
}
export function matchingGeneration(
  records: unknown[][],
  request: FlowRpcRequest,
): unknown[] | undefined {
  const target = request.operationId ?? request.mediaId;
  return records.find(
    (record) =>
      generation(record, request.projectId) &&
      (request.rpcId !== 'eb1hJf' || videoRecord(record)) &&
      (!target || sameId(record[0], target) || sameId(record[2], target)),
  );
}
