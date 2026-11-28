import { app, dialog, session } from 'electron';
import { resolve } from 'node:path';

app.setPath(
  'userData',
  resolve(process.env.FLOW_DESKTOP_HOME, 'electron-profile'),
);
dialog.showErrorBox = (title, detail) => console.error(title, detail);

app.on('browser-window-created', (_event, window) => {
  globalThis.desktopInitiallyVisible = window.isVisible();
});

void app.whenReady().then(async () => {
  // Hold a real panel resource to observe the window before it is ready.
  let holdStyle = true;
  session.defaultSession.webRequest.onBeforeRequest((request, callback) => {
    if (holdStyle && new URL(request.url).pathname === '/orders.css') {
      holdStyle = false;
      globalThis.releaseDesktopStyle = () => {
        delete globalThis.releaseDesktopStyle;
        callback({});
      };
    } else callback({});
  });
  await import('../../packages/desktop/dist/main.js');
});
