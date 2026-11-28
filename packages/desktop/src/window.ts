import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BrowserWindow, WebContentsView, type WebContents } from 'electron';
import type { DesktopPaths } from './paths.js';

const TOP_BAR_HEIGHT = 96;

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

function createToolbarWindow(preloadFile: string): BrowserWindow {
  // The window renders the toolbar itself, avoiding an unused third renderer.
  return new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 960,
    minHeight: 640,
    title: 'Flow Batch Automator',
    backgroundColor: '#151d26',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: preloadFile,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
}

function layoutAppView(window: BrowserWindow, appView: WebContentsView): void {
  const [width = 1360, height = 880] = window.getContentSize();
  appView.setBounds({
    x: 0,
    y: TOP_BAR_HEIGHT,
    width,
    height: Math.max(0, height - TOP_BAR_HEIGHT),
  });
}

export function createDesktopWindow(
  paths: DesktopPaths,
  apiUrl: string,
): DesktopWindow {
  const window = createToolbarWindow(paths.preloadFile);
  const appView = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // BrowserWindow.backgroundColor does not cover child WebContentsViews.
  appView.setBackgroundColor('#0b1319');
  window.contentView.addChildView(appView);
  const layout = (): void => layoutAppView(window, appView);
  layout();
  window.on('resize', layout);
  window.once('closed', () => {
    if (!appView.webContents.isDestroyed()) appView.webContents.close();
  });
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
