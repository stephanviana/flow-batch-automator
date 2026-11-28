import { mkdir } from 'node:fs/promises';
import {
  app,
  dialog,
  ipcMain,
  nativeTheme,
  shell,
  type BrowserWindow,
  type WebContents,
} from 'electron';
import { DEFAULT_PORT } from '@flow-batch/protocol';
import { resolveDesktopPaths, type DesktopPaths } from './paths.js';
import { DesktopRuntime } from './runtime.js';
import { createDesktopWindow } from './window.js';

if (process.platform === 'win32' && process.execPath.startsWith('\\\\')) {
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-gpu-sandbox');
}

nativeTheme.themeSource = 'dark';

let mainWindow: BrowserWindow | undefined;
let appContents: WebContents | undefined;
let runtime: DesktopRuntime | undefined;
let paths: DesktopPaths | undefined;
let quitting = false;

function registerHandlers(
  currentRuntime: DesktopRuntime,
  currentPaths: DesktopPaths,
  apiUrl: string,
): void {
  ipcMain.handle('desktop:snapshot', () => currentRuntime.snapshot());
  ipcMain.handle(
    'desktop:navigate',
    (_event, route: '/orders' | '/connect') => {
      if (!['/orders', '/connect'].includes(route)) return;
      void appContents?.loadURL(`${apiUrl}${route}`);
    },
  );
  ipcMain.handle('desktop:open-login', () => currentRuntime.openLogin());
  ipcMain.handle('desktop:connect-browser', () =>
    currentRuntime.connectBrowser(),
  );
  ipcMain.handle('desktop:select-profile', (_event, name: string) =>
    currentRuntime.selectProfile(name),
  );
  ipcMain.handle('desktop:create-profile', (_event, name: string) =>
    currentRuntime.createProfile(name),
  );
  ipcMain.handle('desktop:pair-executor', async () => {
    const outcome = await currentRuntime.pairExecutor();
    if (outcome.navigateTo)
      void appContents?.loadURL(`${apiUrl}${outcome.navigateTo}`);
    return outcome;
  });
  ipcMain.handle(
    'desktop:install-mcp',
    (_event, client: 'antigravity' | 'codex') =>
      currentRuntime.installMcp(client),
  );
  ipcMain.handle(
    'desktop:open-folder',
    async (_event, target: 'videos' | 'library') => {
      const folder =
        target === 'library' ? currentPaths.libraryDir : currentPaths.videosDir;
      await mkdir(folder, { recursive: true });
      await shell.openPath(folder);
    },
  );
}

async function createWindow(): Promise<void> {
  paths = resolveDesktopPaths(
    process.env,
    app.isPackaged ? process.resourcesPath : undefined,
  );
  runtime = new DesktopRuntime(paths, (progress) => {
    if (mainWindow && !mainWindow.isDestroyed())
      mainWindow.webContents.send('desktop:connection-progress', progress);
  });
  const port = Number(process.env.PORT ?? DEFAULT_PORT);
  const initial = await runtime.start(
    Number.isFinite(port) ? port : DEFAULT_PORT,
  );

  const desktop = createDesktopWindow(paths, initial.apiUrl);
  const { window } = desktop;
  mainWindow = window;
  appContents = desktop.appContents;
  window.on('closed', () => {
    mainWindow = undefined;
    appContents = undefined;
  });
  registerHandlers(runtime, paths, initial.apiUrl);
  await desktop.load();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });
  app.on('window-all-closed', () => {
    app.quit();
  });
  app.on('before-quit', (event) => {
    if (quitting || !runtime) return;
    event.preventDefault();
    quitting = true;
    void runtime.stop().finally(() => {
      app.quit();
    });
  });
  void app
    .whenReady()
    .then(createWindow)
    .catch(async (error: unknown) => {
      const detail =
        error instanceof Error ? (error.stack ?? error.message) : String(error);
      console.error('Desktop startup failed:', detail);
      dialog.showErrorBox('Flow Batch Desktop', detail);
      await runtime?.stop().catch(() => {});
      app.exit(1);
    });
}
