import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseFlowModelCatalog, readFlowPayload } from '../src/index.js';

test('MODEL_CONFIG reads enabled families and exact wire usages without retaining unknown fields', () => {
  const config: unknown[] = Array(6).fill(null);
  config[4] = [
    ['Renamed video family', [['veo_3_1_i2v_lite']], true, 'video_family'],
  ];
  config[5] = [
    ['🍌 Nano Banana Pro', [['GEM_PIX_2']], null, 'nano_banana_pro'],
    [
      '🍌 Nano Banana 3',
      [['BELUGA_THINKING_MED']],
      true,
      'paper_volcano',
      [['Paper Volcano']],
    ],
  ];
  const catalog = parseFlowModelCatalog([config]);
  assert.ok(catalog);
  assert.equal(catalog.models[0]!.available, false);
  assert.equal(catalog.models[1]!.displayName, 'Nano Banana 3');
  assert.equal(catalog.models[1]!.usages[0]!.id, 'BELUGA_THINKING_MED');
  assert.deepEqual(catalog.models[1]!.aliases, ['Paper Volcano']);
  assert.equal(catalog.models[2]!.kind, 'video');
  const result = readFlowPayload(
    { rpcId: 'HTrJv', projectId: 'project', payload: [] },
    [config],
  );
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.value.modelCatalog, catalog);
});

test('MODEL_CONFIG rejects malformed catalogs and unbounded model identifiers', () => {
  assert.equal(parseFlowModelCatalog([]), undefined);
  assert.equal(
    parseFlowModelCatalog([[null, null, null, null, [], ['not a model']]]),
    undefined,
  );
  assert.equal(
    parseFlowModelCatalog([
      [
        null,
        null,
        null,
        null,
        [],
        [['Model', [['invalid key']], true, 'family']],
      ],
    ]),
    undefined,
  );
});
