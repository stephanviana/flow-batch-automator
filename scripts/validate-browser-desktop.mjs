import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { _electron as electron } from 'playwright';
import { verifyDesktopConnection } from './test-support/desktop-connection-browser.mjs';
import { verifyDesktopToolbar } from './test-support/desktop-toolbar-browser.mjs';

const requireDesktop = createRequire(
  new URL('../packages/desktop/package.json', import.meta.url),
);
const directory = resolve('.cache', `desktop-browser-${randomUUID()}`);
await mkdir(directory, { recursive: true });
await mkdir(resolve(directory, 'electron-profile'), { recursive: true });
const errors = [];
const electronEnv = { ...process.env };
delete electronEnv.ELECTRON_RUN_AS_NODE;
let desktop;

async function waitForMain(check, message) {
  for (let round = 0; round < 300; round++) {
    if (await desktop.evaluate(check)) return;
    await delay(100);
  }
  throw new Error(message);
}

async function verifyStartup() {
  await waitForMain(
    () => typeof globalThis.releaseDesktopStyle === 'function',
    'Panel stylesheet was not requested',
  );
  const loading = await desktop.evaluate(({ BrowserWindow, webContents }) => {
    const window = BrowserWindow.getAllWindows()[0];
    const appViews = window.contentView.children.filter(
      (view) => view.webContents.id !== window.webContents.id,
    );
    return {
      initiallyVisible: globalThis.desktopInitiallyVisible,
      visible: window.isVisible(),
      background: window.getBackgroundColor().toLowerCase(),
      renderers: webContents.getAllWebContents().length,
      childViews: appViews.length,
      bounds: appViews[0].getBounds(),
    };
  });
  assert.equal(loading.initiallyVisible, false);
  assert.equal(loading.visible, false, 'Loading panel must remain hidden');
  assert.equal(loading.background, '#151d26');
  assert.equal(loading.renderers, 2, 'Only toolbar and panel need renderers');
  assert.equal(loading.childViews, 1);
  assert.ok(loading.bounds.y >= 80 && loading.bounds.y <= 360);
  await waitForMain(({ BrowserWindow }) => {
    const contents = BrowserWindow.getAllWindows()[0].webContents;
    return (
      contents.getURL().endsWith('/desktop-bar.html') && !contents.isLoading()
    );
  }, 'Toolbar did not finish loading alongside the panel');
  const toolbar = desktop
    .windows()
    .find((page) => page.url().endsWith('/desktop-bar.html'));
  assert.ok(toolbar, 'Toolbar page must be attached');
  await toolbar.locator('#nav-orders').waitFor({ state: 'attached' });
  await desktop.evaluate(() => globalThis.releaseDesktopStyle());
  await waitForMain(
    ({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible(),
    'Window was not shown after both pages loaded',
  );
  return toolbar;
}

async function verifyPanel(toolbar) {
  const panel = desktop
    .windows()
    .find((page) => page.url().endsWith('/orders'));
  assert.ok(panel, 'The panel must be a real Electron WebContentsView');
  await panel.getByLabel('Nome do produto', { exact: true }).waitFor();
  assert.equal(
    await panel
      .getByLabel('Modelo de vídeo no Flow', { exact: true })
      .inputValue(),
    'veo_3_1_i2v_lite',
  );
  const iconWidth = await panel
    .locator('.brand-mark')
    .evaluate(async (image) => {
      await image.decode();
      return image.naturalWidth;
    });
  assert.equal(iconWidth, 512, 'The panel must load the shared app icon');
  assert.equal(
    await panel.evaluate(
      () =>
        globalThis.getComputedStyle(document.documentElement).backgroundColor,
    ),
    'rgb(11, 19, 25)',
  );
  // Exercise the browser's real chooser event without opening the OS dialog.
  const picker = panel.getByLabel('Imagens de referência para o Flow');
  const chooserReady = panel.waitForEvent('filechooser');
  await picker.click();
  const chooser = await chooserReady;
  assert.equal(chooser.isMultiple(), true);
  await chooser.setFiles('scripts/fixtures/reference.png');
  await panel.getByRole('img', { name: 'Referência: reference.png' }).waitFor();
  await panel.screenshot({ path: resolve(directory, 'orders.png') });
  await toolbar.locator('#nav-connect').click();
  await panel.waitForURL('**/connect');
  await toolbar.locator('#nav-orders').click();
  await panel.waitForURL('**/orders');
  await desktop.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].setContentSize(1000, 700);
  });
  await waitForMain(({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0];
    const [width, height] = window.getContentSize();
    const bounds = window.contentView.children
      .find((view) => view.webContents.id !== window.webContents.id)
      .getBounds();
    return bounds.width === width && bounds.height === height - bounds.y;
  }, 'Panel bounds did not follow the resized window');
}

try {
  desktop = await electron.launch({
    timeout: 30000,
    executablePath: requireDesktop('electron'),
    args: [
      ...(process.platform === 'linux' ? ['--no-sandbox'] : []),
      `--user-data-dir=${resolve(directory, 'electron-profile')}`,
      'scripts/test-support/desktop-startup-app.mjs',
    ],
    env: {
      ...electronEnv,
      PORT: '4349',
      LOG_LEVEL: 'silent',
      FLOW_DESKTOP_HOME: directory,
      DATABASE_PATH: resolve(directory, 'state.sqlite'),
      MATERIALS_DIR: resolve(directory, 'materials'),
      FLOW_LIBRARY_DIR: resolve(directory, 'library'),
      FLOW_BROWSER_HOME: resolve(directory, 'flow-browser'),
      FLOW_BROWSER_DOWNLOADS_DIR: resolve(directory, 'downloads'),
      FLOW_AGENT_WORKSPACE: resolve(directory, 'orders'),
    },
  });
  desktop.on('window', (page) => {
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(15000);
    page.on('pageerror', (error) => errors.push(error.message));
  });
  for (const page of desktop.windows()) {
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(15000);
  }
  const toolbar = await verifyStartup();
  console.log(
    'Electron: janela oculta durante carga e dois renderers confirmados.',
  );
  await verifyDesktopToolbar(desktop, toolbar, directory);
  await verifyPanel(toolbar);
  await verifyDesktopConnection(desktop, toolbar);
  assert.deepEqual(errors, []);
  console.log(
    'Electron isolado: abertura, dois renderers, tema escuro, barra de 960 a 1920 px com controles uniformes, altura dinâmica, formulário de perfil, zoom de 125%, seletor múltiplo, navegação e progresso de conexão por IPC sintético passaram. A janela nativa do seletor não foi aberta.',
  );
  console.log(`Evidências: ${directory}`);
} catch (error) {
  console.error(error);
  throw error;
} finally {
  await desktop
    ?.evaluate(() => globalThis.releaseDesktopStyle?.())
    .catch(() => {});
  await desktop?.close();
}
