import { contextBridge, ipcRenderer, webFrame } from 'electron';
import type { DesktopBridge, DesktopConnectionProgress } from './contracts.js';

const bridge: DesktopBridge = {
  onConnectionProgress: (listener) => {
    const receive = (
      _event: Electron.IpcRendererEvent,
      progress: DesktopConnectionProgress,
    ): void => listener(progress);
    ipcRenderer.on('desktop:connection-progress', receive);
    return () =>
      ipcRenderer.removeListener('desktop:connection-progress', receive);
  },
  getSnapshot: () => ipcRenderer.invoke('desktop:snapshot'),
  navigate: (route) => ipcRenderer.invoke('desktop:navigate', route),
  openLogin: () => ipcRenderer.invoke('desktop:open-login'),
  connectBrowser: () => ipcRenderer.invoke('desktop:connect-browser'),
  selectProfile: (name) => ipcRenderer.invoke('desktop:select-profile', name),
  createProfile: (name) => ipcRenderer.invoke('desktop:create-profile', name),
  pairExecutor: () => ipcRenderer.invoke('desktop:pair-executor'),
  installMcp: (client) => ipcRenderer.invoke('desktop:install-mcp', client),
  openFolder: (target) => ipcRenderer.invoke('desktop:open-folder', target),
};

contextBridge.exposeInMainWorld('flowDesktop', bridge);

window.addEventListener('DOMContentLoaded', () => {
  const toolbar = document.querySelector('.desktop-bar');
  if (!toolbar) return;
  const observer = new ResizeObserver(() => {
    ipcRenderer.send(
      'desktop:toolbar-height',
      Math.ceil(
        toolbar.getBoundingClientRect().height * webFrame.getZoomFactor(),
      ),
    );
  });
  observer.observe(toolbar);
  window.addEventListener('unload', () => observer.disconnect(), {
    once: true,
  });
});
