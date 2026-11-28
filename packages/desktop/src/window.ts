import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  BrowserWindow,
  ipcMain,
  WebContentsView,
  type WebContents,
} from 'electron';
import type { DesktopPaths } from './paths.js';

const INITIAL_TOOLBAR_HEIGHT = 96;

export interface DesktopWindow {
  window: BrowserWindow;
  appContents: WebContents;
  load: () => Promise<void>;
}

function lockNavigation(contents: WebContents, allowedPrefix: string): void {
  contents.setWindowOpenHandler(() => ({ action: 'deny' }));
  contents.on('will-navigate', (event, url) => {
    if (!url.startsWith(allowedPrefix)) event.preventDefault();
  });
}

function createToolbarWindow(paths: DesktopPaths): BrowserWindow {
  // The window renders the toolbar itself, avoiding an unused third renderer.
  return new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    title: 'Flow Batch Automator',
    icon: join(paths.assetsDir, 'app-icon.png'),
    backgroundColor: '#151d26',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: paths.preloadFile,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
}

function layoutAppView(
  window: BrowserWindow,
  appView: WebContentsView,
  toolbarHeight: number,
): void {
  const [width = 1360, height = 880] = window.getContentSize();
  appView.setBounds({
    x: 0,
    y: toolbarHeight,
    width,
    height: Math.max(0, height - toolbarHeight),
  });
}

function attachAppView(window: BrowserWindow, appView: WebContentsView): void {
  window.contentView.addChildView(appView);
  let toolbarHeight = INITIAL_TOOLBAR_HEIGHT;
  const layout = (): void => layoutAppView(window, appView, toolbarHeight);
  const resizeToolbar = (
    event: Electron.IpcMainEvent,
    requestedHeight: unknown,
  ): void => {
    if (
      event.sender !== window.webContents ||
      typeof requestedHeight !== 'number' ||
      !Number.isInteger(requestedHeight) ||
      requestedHeight < 80 ||
      requestedHeight > 360
    )
      return;
    if (toolbarHeight === requestedHeight) return;
    toolbarHeight = requestedHeight;
    layout();
  };
  ipcMain.on('desktop:toolbar-height', resizeToolbar);
  layout();
  window.on('resize', layout);
  window.once('closed', () => {
    ipcMain.removeListener('desktop:toolbar-height', resizeToolbar);
    if (!appView.webContents.isDestroyed()) appView.webContents.close();
  });
}

export function createDesktopWindow(
  paths: DesktopPaths,
  apiUrl: string,
): DesktopWindow {
  const window = createToolbarWindow(paths);
  const appView = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // BrowserWindow.backgroundColor does not cover child WebContentsViews.
  appView.setBackgroundColor('#0b1319');
  attachAppView(window, appView);
  const barUrl = pathToFileURL(
    join(paths.assetsDir, 'desktop-bar.html'),
  ).toString();
  lockNavigation(window.webContents, barUrl);
  lockNavigation(appView.webContents, apiUrl);
  return {
    window,
    appContents: appView.webContents,
    async load(): Promise<void> {
      await Promise.all([
        window.loadURL(barUrl),
        appView.webContents.loadURL(`${apiUrl}/orders`),
      ]);
      if (!window.isDestroyed()) window.show();
    },
  };
}
