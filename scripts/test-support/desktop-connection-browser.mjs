import assert from 'node:assert/strict';

export async function verifyDesktopConnection(desktop, toolbar) {
  const snapshot = await toolbar.evaluate(() =>
    globalThis.flowDesktop.getSnapshot(),
  );
  // A synthetic IPC operation exercises the real preload and toolbar, without
  // opening Chrome, pairing an identity or starting a worker against user data.
  await desktop.evaluate(({ ipcMain, BrowserWindow }, initial) => {
    const contents = BrowserWindow.getAllWindows()[0].webContents;
    ipcMain.removeHandler('desktop:connect-browser');
    ipcMain.handle('desktop:connect-browser', () => {
      contents.send('desktop:connection-progress', {
        state: 'connecting',
        message: 'Aguardando a confirmação do executor sintético…',
      });
      return new Promise((resolve) => {
        globalThis.finishDesktopConnection = () => {
          const message = 'Executor sintético conectado.';
          contents.send('desktop:connection-progress', {
            state: 'connected',
            message,
          });
          resolve({
            message,
            snapshot: {
              ...initial,
              executor: {
                clientId: null,
                authorized: true,
                connected: true,
                needsPairing: false,
              },
              executorConnecting: false,
              executorConnectionMessage: message,
            },
          });
        };
      });
    });
  }, snapshot);
  await toolbar.locator('#connect-browser').click();
  await toolbar
    .getByText('Aguardando a confirmação do executor sintético…', {
      exact: true,
    })
    .waitFor();
  assert.equal(await toolbar.locator('#connect-browser').isDisabled(), true);
  assert.equal(await toolbar.locator('#profile-select').isDisabled(), true);
  assert.equal(await toolbar.locator('#nav-orders').isEnabled(), true);
  assert.equal(await toolbar.locator('#nav-connect').isEnabled(), true);
  assert.equal(await toolbar.locator('#open-videos').isEnabled(), true);
  const panel = desktop
    .windows()
    .find((page) => page.url().endsWith('/orders'));
  await toolbar.locator('#nav-connect').click();
  await panel.waitForURL('**/connect');
  await toolbar.locator('#nav-orders').click();
  await panel.waitForURL('**/orders');
  await desktop.evaluate(() => globalThis.finishDesktopConnection());
  await toolbar
    .locator('#feedback')
    .filter({ hasText: 'Executor sintético conectado.' })
    .waitFor();
  assert.equal(await toolbar.locator('#connect-browser').isEnabled(), true);
  assert.equal(await toolbar.locator('#pair-executor').isDisabled(), true);
  await desktop.evaluate(({ ipcMain, BrowserWindow }) => {
    ipcMain.removeHandler('desktop:connect-browser');
    ipcMain.handle('desktop:connect-browser', () => {
      const message = 'Falha sintética na conexão.';
      BrowserWindow.getAllWindows()[0].webContents.send(
        'desktop:connection-progress',
        { state: 'failed', message },
      );
      throw new Error(message);
    });
  });
  await toolbar.locator('#connect-browser').click();
  await toolbar
    .locator('#feedback.error')
    .filter({ hasText: 'Falha sintética na conexão.' })
    .waitFor();
  assert.equal(await toolbar.locator('#connect-browser').isEnabled(), true);
}
