import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';
import { createApp } from '../packages/orchestrator/dist/app.js';
import { loadConfig } from '../packages/orchestrator/dist/config.js';
import { installInstructions } from '../packages/orchestrator/dist/library/install.js';
import { localClient } from '../packages/orchestrator/dist/agent-client/http.js';

const directory = resolve('.cache', `models-browser-${randomUUID()}`);
await mkdir(directory, { recursive: true });
const config = loadConfig({
  PORT: '4396',
  LOG_LEVEL: 'silent',
  DATABASE_PATH: resolve(directory, 'state.sqlite'),
  LIBRARY_DIR: resolve(directory, 'library'),
});
installInstructions(
  resolve('packages/creative-rules'),
  config.libraryDirectory,
);
let includeBeluga = true;
let renamed = false;
const app = createApp(config, {
  readModels: async () => ({
    models: [
      {
        kind: 'image',
        id: 'retired',
        displayName: 'Nano Banana Pro',
        available: false,
        aliases: [],
        usages: [{ id: 'GEM_PIX_2' }],
      },
      {
        kind: 'image',
        id: 'new',
        displayName: renamed ? 'Nano Banana 3 atual' : 'Nano Banana 3',
        available: true,
        aliases: [],
        usages: [{ id: 'BELUGA_THINKING_MED' }],
      },
      {
        kind: 'image',
        id: 'beluga',
        displayName: 'Nano Banana 2.1',
        available: includeBeluga,
        aliases: [],
        usages: [{ id: 'BELUGA' }],
      },
      {
        kind: 'video',
        id: 'omni',
        displayName: 'Omni 1.2 Flash',
        available: true,
        aliases: [],
        usages: [{ id: 'macaron_cookie_i2v_8s' }],
      },
      {
        kind: 'video',
        id: 'veo',
        displayName: 'Veo 3.1 Lite',
        available: true,
        aliases: [],
        usages: [{ id: 'veo_3_1_i2v_lite' }],
      },
    ],
  }),
});
let browser;
try {
  await app.listen({ host: config.host, port: config.port });
  browser = await chromium.launch({ channel: 'chromium', headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:4396/orders');
  await page.waitForFunction(() =>
    document
      .querySelector('#models-status')
      .textContent.includes('Modelos ativos consultados'),
  );
  const image = page.getByLabel('Modelo de imagem no Flow', { exact: true });
  const video = page.getByLabel('Modelo de vídeo no Flow', { exact: true });
  assert.equal(await image.inputValue(), 'BELUGA_THINKING_MED');
  assert.equal(await video.inputValue(), 'veo_3_1_i2v_lite');
  assert.deepEqual(await image.locator('option').allTextContents(), [
    'Nano Banana 3',
    'Nano Banana 2.1',
  ]);
  assert.ok(
    (await video.locator('option').allTextContents()).includes(
      'Omni 1.2 Flash',
    ),
  );
  await image.selectOption('BELUGA');
  await page
    .getByLabel('Nome do pedido', { exact: true })
    .fill('Pedido com modelos ativos');
  await page
    .getByLabel('Nome do produto', { exact: true })
    .fill('Produto de teste');
  await page
    .getByLabel('Imagens de referência para o Flow')
    .setInputFiles('scripts/fixtures/reference.png');
  await page.getByLabel('Formato', { exact: true }).selectOption('factory');
  await page.getByLabel('Variações', { exact: true }).fill('1');
  renamed = true;
  await page
    .getByRole('button', { name: 'Atualizar modelos', exact: true })
    .click();
  await page.waitForFunction(() =>
    document
      .querySelector('select[name="imageModel"]')
      .options[0].textContent.includes('atual'),
  );
  assert.equal(await image.inputValue(), 'BELUGA');
  assert.equal(
    await page.getByLabel('Nome do produto', { exact: true }).inputValue(),
    'Produto de teste',
  );
  assert.equal(await page.locator('.reference-selection li').count(), 1);
  await page
    .getByRole('button', { name: 'Salvar pedido', exact: true })
    .click();
  await page.waitForFunction(() =>
    document.querySelector('#status').textContent.includes('Pedido 1 salvo'),
  );
  const api = await localClient('http://127.0.0.1:4396');
  const before = (await api('/manage/orders')).orders[0];
  assert.equal(before.imageModel, 'BELUGA');
  assert.equal(before.videoModel, 'veo_3_1_i2v_lite');
  await image.selectOption('BELUGA');
  await page
    .getByLabel('Nome do pedido', { exact: true })
    .fill('Rascunho preservado');
  includeBeluga = false;
  await page
    .getByRole('button', { name: 'Atualizar modelos', exact: true })
    .click();
  await page.waitForFunction(
    () =>
      document.querySelector('select[name="imageModel"]').selectedOptions[0]
        ?.disabled === true,
  );
  assert.equal(await image.inputValue(), 'BELUGA');
  assert.equal(await image.evaluate((node) => node.validity.valid), false);
  assert.equal(
    await page.getByLabel('Nome do pedido', { exact: true }).inputValue(),
    'Rascunho preservado',
  );
  assert.deepEqual((await api('/manage/orders')).orders[0], before);
  await page.setViewportSize({ width: 320, height: 900 });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= globalThis.innerWidth,
    ),
    true,
  );
  await page.screenshot({
    path: resolve(directory, 'models-mobile.png'),
    fullPage: true,
  });
  assert.deepEqual(errors, []);
  console.log(
    'Validated live image/video catalogs, preserved selection and materials, unavailable model handling, immutable saved orders and mobile layout in isolated Chromium.',
  );
} finally {
  await browser?.close();
  await app.close();
}
