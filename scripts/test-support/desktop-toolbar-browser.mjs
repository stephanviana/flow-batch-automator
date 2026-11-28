import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

async function fittedToolbarHeight(desktop) {
  for (let round = 0; round < 100; round++) {
    const layout = await desktop.evaluate(async ({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0];
      const cssHeight = await window.webContents.executeJavaScript(
        'document.querySelector(".desktop-bar").getBoundingClientRect().height',
      );
      const toolbarHeight = Math.ceil(
        cssHeight * window.webContents.getZoomFactor(),
      );
      const bounds = window.contentView.children
        .find((view) => view.webContents.id !== window.webContents.id)
        .getBounds();
      return { toolbarHeight, bounds, height: window.getContentSize()[1] };
    });
    if (
      layout.bounds.y === layout.toolbarHeight &&
      layout.bounds.height === layout.height - layout.toolbarHeight
    )
      return layout.toolbarHeight;
    await delay(20);
  }
  assert.fail(
    'Panel must follow the toolbar height without clipping or overlap',
  );
}

async function verifyControls(toolbar) {
  const geometry = await toolbar.locator('.desktop-bar').evaluate((header) => {
    const bounds = header.getBoundingClientRect();
    const controls = [...header.querySelectorAll('button, select, input')]
      .filter((control) => control.getBoundingClientRect().height > 0)
      .map((control) => {
        const rect = control.getBoundingClientRect();
        const style = globalThis.getComputedStyle(control);
        return {
          id: control.id,
          tag: control.tagName,
          inToolbar: Boolean(control.closest('.toolbar-controls')),
          height: rect.height,
          left: rect.left,
          right: rect.right,
          bottom: rect.bottom,
          font: style.fontFamily,
          fontSize: style.fontSize,
          lineHeight: style.lineHeight,
        };
      });
    return { controls, width: bounds.width, bottom: bounds.bottom };
  });
  assert.ok(geometry.controls.length >= 10);
  for (const control of geometry.controls) {
    assert.equal(control.height, 36, `${control.id}: uniform control height`);
    assert.equal(
      control.fontSize,
      '13px',
      `${control.id}: consistent type size`,
    );
    assert.equal(control.font, geometry.controls[0].font);
    if (control.tag === 'BUTTON')
      assert.equal(control.lineHeight, geometry.controls[0].lineHeight);
    if (!control.inToolbar)
      assert.ok(
        control.left >= 0 && control.right <= geometry.width,
        `${control.id}: horizontal clipping`,
      );
    assert.ok(
      control.bottom <= geometry.bottom,
      `${control.id}: vertical clipping`,
    );
  }
  for (const group of [
    '.nav-group',
    '.profile-group',
    '.browser-actions',
    '.integration-actions',
  ]) {
    const positions = await toolbar
      .locator(`${group} button, ${group} select`)
      .evaluateAll((controls) =>
        controls.map((control) => control.getBoundingClientRect().top),
      );
    assert.equal(new Set(positions).size, 1, `${group}: controls must align`);
  }
}

async function verifySingleRow(toolbar, width) {
  const layout = await toolbar.locator('.toolbar-controls').evaluate((row) => ({
    positions: [...row.querySelectorAll('button, select')].map(
      (control) => control.getBoundingClientRect().top,
    ),
    fits: row.scrollWidth <= row.clientWidth,
    pageFits: document.documentElement.scrollWidth === globalThis.innerWidth,
  }));
  assert.equal(
    new Set(layout.positions).size,
    1,
    'All main controls must share one row',
  );
  assert.equal(
    layout.pageFits,
    true,
    'The toolbar must contain its own scrolling',
  );
  if (width >= 1360)
    assert.equal(layout.fits, true, `All controls must fit at ${width}px`);
  for (const id of ['open-videos', 'nav-orders']) {
    const button = toolbar.locator(`#${id}`);
    await button.scrollIntoViewIfNeeded();
    assert.equal(
      await button.evaluate((control) => {
        const viewport = control
          .closest('.toolbar-controls')
          .getBoundingClientRect();
        const bounds = control.getBoundingClientRect();
        return bounds.left >= viewport.left && bounds.right <= viewport.right;
      }),
      true,
      `${id}: scrolling must make the control reachable`,
    );
  }
  await toolbar.locator('.toolbar-controls').evaluate((row) => {
    row.scrollLeft = 0;
  });
}

async function verifyHeightBoundary(desktop) {
  const unchanged = await desktop.evaluate(({ BrowserWindow, ipcMain }) => {
    const window = BrowserWindow.getAllWindows()[0];
    const contents = window.contentView.children.find(
      (view) => view.webContents.id !== window.webContents.id,
    );
    const before = contents.getBounds().y;
    for (const invalid of [null, '200', NaN, Infinity, 79, 361, 150.5])
      ipcMain.emit(
        'desktop:toolbar-height',
        { sender: window.webContents },
        invalid,
      );
    ipcMain.emit(
      'desktop:toolbar-height',
      { sender: contents.webContents },
      200,
    );
    return contents.getBounds().y === before;
  });
  assert.equal(
    unchanged,
    true,
    'Only valid height reports from the toolbar are accepted',
  );
}

export async function verifyDesktopToolbar(desktop, toolbar, directory) {
  for (const width of [1920, 1360, 1100, 960]) {
    await desktop.evaluate(({ BrowserWindow }, size) => {
      BrowserWindow.getAllWindows()[0].setContentSize(size, 880);
    }, width);
    await toolbar.waitForFunction(
      (size) => globalThis.innerWidth === size,
      width,
    );
    await fittedToolbarHeight(desktop);
    await verifyControls(toolbar);
    await verifySingleRow(toolbar, width);
    await toolbar
      .locator('.desktop-bar')
      .screenshot({ path: resolve(directory, `toolbar-${width}.png`) });
  }
  const before = await fittedToolbarHeight(desktop);
  await toolbar.locator('#new-profile').click();
  await toolbar.locator('#new-profile-name').fill('conta-de-trabalho');
  const expanded = await fittedToolbarHeight(desktop);
  assert.ok(expanded > before, 'Profile form must expand the toolbar');
  await verifyControls(toolbar);
  await toolbar
    .locator('.desktop-bar')
    .screenshot({ path: resolve(directory, 'toolbar-profile.png') });
  await toolbar.locator('#cancel-profile').click();
  assert.equal(await fittedToolbarHeight(desktop), before);
  await desktop.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1.25);
  });
  await toolbar.waitForFunction(() => globalThis.innerWidth === 768);
  await fittedToolbarHeight(desktop);
  await verifyControls(toolbar);
  await verifySingleRow(toolbar);
  await toolbar
    .locator('.desktop-bar')
    .screenshot({ path: resolve(directory, 'toolbar-zoom.png') });
  await desktop.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(1);
  });
  await toolbar.waitForFunction(() => globalThis.innerWidth === 960);
  await fittedToolbarHeight(desktop);
  await verifyHeightBoundary(desktop);
}
