import assert from 'node:assert/strict';
import { test } from 'node:test';
import { randomUUID } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { fixture, management } from './support.js';
import { instructions } from './instruction-fixture.js';
import { draft, image } from './orders-support.js';
import { MaterialFiles } from '../src/orders/material-files.js';
import { OrderRepository } from '../src/orders/repository.js';
import { LibraryStore } from '../src/library/store.js';
import { baseDocument, emptyModules } from '../src/library/modular.js';
import { writeDraft } from '../src/library/files.js';
import { checkout } from '../src/agent-client/workspace.js';
import type { AgentApi } from '../src/agent-client/http.js';

test('authenticated local formats load without a rebuild and checkout captures templates and image contracts immutably', async (t) => {
  const f = await fixture(t);
  rmSync(join(f.config.libraryDirectory, 'instrucoes'), { recursive: true });
  writeDraft(f.config.libraryDirectory, {
    ...emptyModules(),
    'base.md': baseDocument({ common: 'Synthetic common rules.' }),
    ...instructions.dynamicFormatFiles(),
  });
  const headers = await management(f);
  const api = (async (path: string, body?: unknown, binary = false) => {
    const response = await f.app.inject({
      url: path,
      method: body === undefined ? 'GET' : 'POST',
      headers,
      ...(body === undefined
        ? {}
        : {
            payload: JSON.stringify(body),
            headers: { ...headers, 'content-type': 'application/json' },
          }),
    });
    assert.equal(response.statusCode, 200, response.body);
    return binary ? response.rawPayload : response.json();
  }) as AgentApi;
  assert.equal(
    (
      await f.app.inject({
        url: '/manage/formats',
        headers: { host: headers.host! },
      })
    ).statusCode,
    403,
  );
  const catalog = await api<{
    formats: { id: string; name: string; images: number }[];
  }>('/manage/formats');
  assert.equal(
    catalog.formats.find((entry) => entry.id === 'local-demo')?.images,
    1,
  );
  const repo = new OrderRepository(f.database);
  const material = await new MaterialFiles(
    f.config.materialsDirectory,
    repo.materials,
  ).import(Readable.from(image), 'fixture.png');
  const input = draft(material.id);
  input.products = [input.products[0]!];
  input.products[0]!.groups = [
    { id: randomUUID(), format: 'local-demo', count: 1 },
  ];
  const registered = await api<{
    id: string;
    number: number;
    products: typeof input.products;
  }>('/manage/orders', input);
  assert.deepEqual(registered.products[0]!.groups[0]!.imageSources, {
    hook: 'hook',
    body: 'hook',
    cta: 'hook',
  });
  const another = await api<{ id: string }>('/manage/orders', {
    ...input,
    id: randomUUID(),
  });
  const reserved = await checkout(
    api,
    registered.number,
    'local-formats-test',
    join(dirname(f.config.databasePath), 'checkout'),
  );
  assert.doesNotMatch(
    JSON.stringify(reserved.preparation),
    /"presenterImage"|"ctaImage"/,
  );
  assert.match(JSON.stringify(reserved.context), /captured fixture/);
  const revision = reserved.context.revision;
  writeDraft(
    f.config.libraryDirectory,
    instructions.dynamicFormatFiles(
      'local-demo',
      { hook: 'hook', body: 'body', cta: 'cta' },
      'changed future fixture',
    ),
  );
  const changed = await api<{ formats: { id: string; images: number }[] }>(
    '/manage/formats',
  );
  assert.equal(
    changed.formats.find((entry) => entry.id === 'local-demo')?.images,
    3,
  );
  const stale = await f.app.inject({
    url: `/manage/orders/${another.id}/claim`,
    method: 'POST',
    headers,
    payload: { worker: 'stale-fixture' },
  });
  assert.equal(stale.statusCode, 409, stale.body);
  assert.match(stale.body, /contrato de imagens/);
  const variation = reserved.variationPlan[0]!;
  const published = await api<{
    preparation: {
      manifests: {
        tasks: {
          id: string;
          reuseImageFrom?: string;
          original: { videoPrompt: string };
        }[];
      }[];
    };
    preparationHash: string;
  }>(`/manage/orders/${registered.id}/prepare`, {
    leaseId: reserved.leaseId,
    libraryRevision: revision,
    products: [
      {
        id: registered.products[0]!.id,
        variations: [
          {
            id: variation.id,
            name: variation.name,
            format: variation.format,
            imageSources: { hook: 'hook', body: 'hook', cta: 'hook' },
            hookImage: {
              prompt: 'Synthetic product.',
              negative_prompt: 'Fixture exclusions.',
              aspect_ratio: '9:16',
            },
            copy: {
              hook: 'Gancho sintético.',
              body: 'Body sintético.',
              cta: 'CTA sintético.',
            },
          },
        ],
      },
    ],
  });
  const takes = published.preparation.manifests[0]!.tasks;
  assert.equal(takes.length, 3);
  assert.equal(takes[1]!.reuseImageFrom, takes[0]!.id);
  assert.equal(takes[2]!.reuseImageFrom, takes[0]!.id);
  assert.match(takes[0]!.original.videoPrompt, /captured fixture/);
  assert.doesNotMatch(takes[0]!.original.videoPrompt, /changed future/);
  assert.equal(
    repo.get(registered.id).preparationHash,
    published.preparationHash,
  );
  assert.match(
    new LibraryStore(f.config.libraryDirectory).revision(revision).files[
      'formatos/local-demo.md'
    ]!,
    /captured fixture/,
  );
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM dispatch_commands').get()!.n,
    0,
  );
  assert.equal(
    f.database.prepare('SELECT COUNT(*) AS n FROM queue_tasks').get()!.n,
    0,
  );
  writeFileSync(
    join(f.config.libraryDirectory, 'formatos/local-demo.json'),
    '{invalid',
  );
  const invalid = await f.app.inject({ url: '/manage/formats', headers });
  assert.equal(invalid.statusCode, 409);
  assert.match(invalid.body, /local-demo.json/);
  const capabilities = await api<{ contract: string; formatsProblem: string }>(
    '/manage/agent/capabilities',
  );
  assert.equal(capabilities.contract, 'flow-orders/6');
  assert.match(capabilities.formatsProblem, /local-demo.json/);
});
