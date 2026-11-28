import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFlowPayload, type FlowRpcRequest } from '../src/index.js';

const projectId = 'project-one';
const mediaId = 'image-one';
const operationId = 'image-operation';
const imageUrl = 'https://flow.google.com/asb/opaque-image-file';

function imageRecord(
  project = projectId,
  media = mediaId,
  url = imageUrl,
): unknown[] {
  const detail = Array<unknown>(14).fill(null);
  detail[13] = url;
  return [
    media,
    project,
    operationId,
    null,
    null,
    null,
    [detail, null, [768, 1376]],
  ];
}

function request(rpcId: 'Zzl0ze' | 'as29s'): FlowRpcRequest {
  return {
    rpcId,
    projectId,
    mediaId,
    sourceMediaId: mediaId,
    operationId,
    mediaKind: 'image',
    payload: [],
  };
}

test('image reads return the URL of the exact project and media, never its neighbor', () => {
  const payload = [
    [
      imageRecord(
        projectId,
        'neighbor',
        'https://flow.google.com/asb/neighbor',
      ),
      imageRecord(),
    ],
  ];
  assert.deepEqual(readFlowPayload(request('Zzl0ze'), payload), {
    ok: true,
    value: { sourceFound: true, mediaId, operationId, imageUrl },
  });
  assert.deepEqual(readFlowPayload(request('as29s'), payload), {
    ok: true,
    value: { mediaId, imageAvailable: true, imageUrl },
  });
});

test('image reads reject foreign projects, mismatched identities, unsafe URLs and video posters', () => {
  const poster = imageRecord();
  poster[7] = [[imageUrl]];
  for (const payload of [
    [imageRecord('other-project')],
    [imageRecord(projectId, 'another-image')],
    [imageRecord(projectId, mediaId, 'https://example.com/image/file')],
    [imageRecord(projectId, mediaId, 'https://flow-content.google/video/file')],
    [[mediaId, projectId, operationId, null, null, [], null, [[imageUrl]]]],
    [poster],
  ]) {
    assert.deepEqual(readFlowPayload(request('as29s'), payload), {
      ok: true,
      value: { mediaId: null, imageAvailable: false },
    });
  }
  assert.deepEqual(
    readFlowPayload({ ...request('as29s'), operationId: 'other-operation' }, [
      imageRecord(),
    ]),
    {
      ok: true,
      value: { mediaId: null, imageAvailable: false },
    },
  );
});

test('uploaded references retain their media ID and expose their native image URL', () => {
  const reference = [
    mediaId,
    projectId,
    operationId,
    null,
    null,
    [null, null, null, null, null, imageUrl],
    [
      null,
      [null, null, null, imageUrl, 0],
      [923, 1948],
      null,
      null,
      [imageUrl],
    ],
  ];
  assert.deepEqual(readFlowPayload(request('Zzl0ze'), [reference]), {
    ok: true,
    value: { sourceFound: true, mediaId, operationId, imageUrl },
  });
  assert.deepEqual(readFlowPayload(request('as29s'), [reference]), {
    ok: true,
    value: { mediaId, imageAvailable: true, imageUrl },
  });
});

test('malformed uploaded image details cannot borrow a URL from generic metadata', () => {
  for (const detail of [
    [null, [null, null, null, imageUrl, 1], [923, 1948]],
    [null, [null, null, null, imageUrl, 0], [0, 1948]],
    [null, [null, null, null, 'https://example.com/image', 0], [923, 1948]],
  ]) {
    const reference = [
      mediaId,
      projectId,
      operationId,
      null,
      null,
      [imageUrl],
      detail,
    ];
    assert.deepEqual(readFlowPayload(request('as29s'), [reference]), {
      ok: true,
      value: { mediaId: null, imageAvailable: false },
    });
  }
});

test('ambiguous image identities never choose an arbitrary URL', () => {
  const payload = [
    imageRecord(),
    imageRecord(
      projectId,
      mediaId,
      'https://flow.google.com/asb/different-file',
    ),
  ];
  assert.deepEqual(readFlowPayload(request('as29s'), payload), {
    ok: true,
    value: { mediaId: null, imageAvailable: false },
  });
  assert.deepEqual(readFlowPayload(request('Zzl0ze'), payload), {
    ok: true,
    value: { sourceFound: false },
  });
});

test('legacy media URL is accepted only when its file ID matches the project-bound image', () => {
  const url = `https://flow-content.google/image/${mediaId}`;
  assert.deepEqual(readFlowPayload(request('as29s'), [[url]]), {
    ok: true,
    value: { mediaId, imageAvailable: true, imageUrl: url },
  });
  assert.deepEqual(
    readFlowPayload(request('as29s'), [
      ['https://flow-content.google/image/another-image'],
    ]),
    {
      ok: true,
      value: { mediaId: null, imageAvailable: false },
    },
  );
});
