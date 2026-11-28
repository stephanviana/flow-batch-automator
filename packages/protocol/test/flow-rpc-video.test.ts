import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { readFlowPayload, type FlowRpcRequest } from '../src/index.js';

const projectId = randomUUID();
const mediaId = randomUUID();
const libraryAssetId = randomUUID();
const videoUrl = `https://flow-content.google/video/${mediaId}`;

function videoRecord(project = projectId, media = mediaId): unknown[] {
  const clip = Array<unknown>(9).fill(null);
  clip[8] = videoUrl;
  return [media, project, libraryAssetId, null, null, [], null, [clip]];
}

function request(rpcId: FlowRpcRequest['rpcId']): FlowRpcRequest {
  return {
    rpcId,
    projectId,
    operationId: mediaId,
    mediaId,
    mediaKind: 'video',
    payload: [],
  };
}

test('native video replies preserve the media handle instead of the library asset', () => {
  for (const rpcId of ['eb1hJf', 'jwpduf', 'Zzl0ze', 'as29s'] as const) {
    const reply = readFlowPayload(request(rpcId), [[videoRecord()]]);
    assert.deepEqual(reply, {
      ok: true,
      value: {
        operationId: mediaId,
        mediaId,
        status: '',
        ...(rpcId === 'eb1hJf' ? {} : { videoUrl }),
      },
    });
  }
  const legacy = readFlowPayload(
    { rpcId: 'jwpduf', projectId, operationId: mediaId, payload: [] },
    [[videoRecord()]],
  );
  assert.ok(legacy.ok);
  assert.equal(legacy.value.mediaId, libraryAssetId);
});

test('native listing binds the exact project and operation to its media handle', () => {
  const header = [
    libraryAssetId,
    null,
    null,
    ['Video', [1, 0], null, null, mediaId, randomUUID()],
    projectId,
  ];
  assert.deepEqual(readFlowPayload(request('Zzl0ze'), [null, [header]]), {
    ok: true,
    value: { operationId: mediaId, mediaId },
  });
  for (const patch of [
    { projectId: randomUUID() },
    { operationId: randomUUID() },
    { operationId: libraryAssetId },
    { operationId: undefined },
  ])
    assert.deepEqual(
      readFlowPayload({ ...request('Zzl0ze'), ...patch }, [[header]]),
      { ok: true, value: { mediaId: null } },
    );
});

test('native reads reject foreign, unrelated and unscoped video URLs', () => {
  for (const rpcId of ['jwpduf', 'as29s'] as const) {
    for (const payload of [
      [videoRecord(randomUUID())],
      [videoRecord(projectId, randomUUID())],
      [[videoUrl]],
    ])
      assert.equal(readFlowPayload(request(rpcId), payload).ok, false);
  }
  assert.equal(
    readFlowPayload({ ...request('as29s'), mediaId: libraryAssetId }, [
      videoRecord(),
    ]).ok,
    false,
  );
});

test('native status preserves an exact refusal without accepting unrelated media', () => {
  const details = Array<unknown>(9).fill(null);
  details[8] = [4, ['PUBLIC_ERROR_UNSAFE_GENERATION']];
  const reply = readFlowPayload(request('jwpduf'), [
    [mediaId, projectId, libraryAssetId, null, null, details],
  ]);
  assert.ok(reply.ok);
  assert.equal(reply.value.complaint, 'unsafe_generation');
  assert.equal(reply.value.videoUrl, undefined);
});
