import { setTimeout as delay } from 'node:timers/promises';
import type { Page } from 'playwright-core';
import { ExecutionError } from './errors.js';

export async function ensureBrowserRendering(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  try {
    const window = await cdp.send('Browser.getWindowForTarget');
    if (window.bounds.windowState === 'minimized')
      await cdp.send('Browser.setWindowBounds', {
        windowId: window.windowId,
        bounds: { windowState: 'normal' },
      });
    await page.bringToFront();
    const rendered = await Promise.race([
      page.evaluate(
        () =>
          new Promise<boolean>((resolve) => {
            requestAnimationFrame(() =>
              resolve(document.visibilityState === 'visible'),
            );
          }),
      ),
      delay(3000).then(() => false),
    ]);
    if (!rendered) throw new Error('No visible frame');
  } catch {
    throw new ExecutionError(
      'flow_browser_not_rendering',
      'O Chrome não confirmou uma janela visível e renderizando. Restaure a janela antes de continuar.',
      true,
    );
  } finally {
    await cdp.detach().catch(() => {});
  }
}
