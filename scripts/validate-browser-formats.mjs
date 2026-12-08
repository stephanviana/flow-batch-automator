import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../packages/orchestrator/dist/app.js';
import { loadConfig } from '../packages/orchestrator/dist/config.js';
import { installInstructions } from '../packages/orchestrator/dist/library/install.js';
import { writeDraft } from '../packages/orchestrator/dist/library/files.js';
import { localClient } from '../packages/orchestrator/dist/agent-client/http.js';
import { checkout } from '../packages/orchestrator/dist/agent-client/workspace.js';
import { dynamicFormatFiles } from './test-support/instruction-package.mjs';

const directory = resolve('.cache', `formats-browser-${randomUUID()}`);
await mkdir(directory, { recursive: true });
const config = loadConfig({
  HOST: '127.0.0.1',
  PORT: '4394',
  LOG_LEVEL: 'silent',
  DATABASE_PATH: resolve(directory, 'state.sqlite'),
  LIBRARY_DIR: resolve(directory, 'library'),
});
installInstructions(
  resolve('packages/creative-rules'),
  config.libraryDirectory,
);
const app = createApp(config);
const base = 'http://127.0.0.1:4394';
let browser;
try {
  await app.listen({ host: config.host, port: config.port });
  browser = await chromium.launch({ channel: 'chromium', headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${base}/orders`);
  const format = page.getByLabel('Formato', { exact: true });
  await format.selectOption('factory');
  await page
    .getByLabel('Nome do pedido', { exact: true })
    .fill('Pedido de formato local');
  await page
    .getByLabel('Nome do produto', { exact: true })
    .fill('Produto sintético');
  await page
    .getByLabel('Imagens de referência para o Flow')
    .setInputFiles('scripts/fixtures/reference.png');
  await page.getByLabel('Variações', { exact: true }).fill('1');
  const files = dynamicFormatFiles();
  writeDraft(config.libraryDirectory, files);
  await page
    .getByRole('button', { name: 'Atualizar formatos', exact: true })
    .click();
  await page.waitForFunction(() =>
    document
      .querySelector('#status')
      .textContent.includes('formato(s) disponíveis'),
  );
  await format.selectOption('local-demo');
  assert.equal(
    await page.getByLabel('Nome do produto', { exact: true }).inputValue(),
    'Produto sintético',
  );
  writeFileSync(
    resolve(config.libraryDirectory, 'formatos/local-demo.json'),
    '{invalid',
  );
  await page
    .getByRole('button', { name: 'Atualizar formatos', exact: true })
    .click();
  await page.waitForFunction(() =>
    document.querySelector('#status').classList.contains('error'),
  );
  assert.equal(await format.inputValue(), 'local-demo');
  assert.equal(
    await page.getByLabel('Nome do produto', { exact: true }).inputValue(),
    'Produto sintético',
  );
  assert.equal(await page.locator('.reference-selection li').count(), 1);
  writeDraft(config.libraryDirectory, files);
  await page
    .getByRole('button', { name: 'Atualizar formatos', exact: true })
    .click();
  await page.waitForFunction(() =>
    document
      .querySelector('#status')
      .textContent.includes('formato(s) disponíveis'),
  );
  assert.equal(await format.inputValue(), 'local-demo');
  await page
    .getByRole('button', { name: 'Salvar pedido', exact: true })
    .click();
  await page.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Pedido 1 salvo'),
  );
  const api = await localClient(base);
  const { orders } = await api('/manage/orders');
  assert.equal(orders[0].products[0].groups[0].format, 'local-demo');
  const reserved = await checkout(
    api,
    1,
    'synthetic-browser',
    resolve(directory, 'checkout'),
  );
  const variation = reserved.preparation.products[0].variations[0];
  assert.deepEqual(variation.imageSources, {
    hook: 'hook',
    body: 'hook',
    cta: 'hook',
  });
  assert.equal(variation.presenterImage, undefined);
  variation.hookImage = {
    prompt: 'Synthetic fixture.',
    negative_prompt: 'Synthetic exclusions.',
    aspect_ratio: '9:16',
  };
  variation.copy = {
    hook: 'Gancho da fixture.',
    body: 'Body da fixture.',
    cta: 'CTA da fixture.',
  };
  writeDraft(
    config.libraryDirectory,
    dynamicFormatFiles('local-demo', undefined, 'future fixture'),
  );
  const published = await api(
    `/manage/orders/${orders[0].id}/prepare`,
    reserved.preparation,
  );
  const takes = published.preparation.manifests[0].tasks;
  assert.equal(takes.length, 3);
  assert.equal(takes[1].reuseImageFrom, takes[0].id);
  assert.equal(takes[2].reuseImageFrom, takes[0].id);
  assert.match(takes[0].original.videoPrompt, /captured fixture/);
  assert.doesNotMatch(takes[0].original.videoPrompt, /future fixture/);
  await page.setViewportSize({ width: 375, height: 900 });
  assert.equal(
    await page
      .getByRole('button', { name: 'Atualizar formatos', exact: true })
      .isVisible(),
    true,
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= globalThis.innerWidth,
    ),
    true,
  );
  await page.screenshot({
    path: resolve(directory, 'formats-mobile.png'),
    fullPage: true,
  });
  writeFileSync(
    resolve(config.libraryDirectory, 'formatos/local-demo.json'),
    '{invalid',
  );
  await page.reload();
  await page.waitForFunction(() =>
    document
      .querySelector('#orders')
      .textContent.includes('Pedido de formato local'),
  );
  await page.waitForFunction(() =>
    document.querySelector('#status').classList.contains('error'),
  );
  const database = new DatabaseSync(config.databasePath);
  try {
    assert.equal(
      database.prepare('SELECT COUNT(*) AS n FROM dispatch_commands').get().n,
      0,
    );
    assert.equal(
      database.prepare('SELECT COUNT(*) AS n FROM queue_tasks').get().n,
      0,
    );
  } finally {
    database.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    'Validated live format refresh, preserved draft, invalid metadata, dynamic checkout, immutable templates and three takes in isolated Chromium. No paid generation.',
  );
} finally {
  await browser?.close();
  await app.close();
}
