import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { chromium, type Page } from 'playwright-core';
import { applyGenerationSettings } from '../src/executor/settings.js';
import { generationHtml } from './generation-fixture.js';

async function settingsPage(t: TestContext): Promise<Page> {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(generationHtml());
  return page;
}

test('settings restore a minimized Chrome window before selecting controls', async (t) => {
  const page = await settingsPage(t);
  const cdp = await page.context().newCDPSession(page);
  const window = await cdp.send('Browser.getWindowForTarget');
  await cdp.send('Browser.setWindowBounds', {
    windowId: window.windowId,
    bounds: { windowState: 'minimized' },
  });
  assert.equal(
    (await cdp.send('Browser.getWindowForTarget')).bounds.windowState,
    'minimized',
  );
  assert.equal(
    await applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    0,
  );
  assert.equal(
    (await cdp.send('Browser.getWindowForTarget')).bounds.windowState,
    'normal',
  );
  assert.equal(await page.evaluate(() => document.visibilityState), 'visible');
  assert.deepEqual(
    await page.evaluate(
      () => (window as unknown as { counts: unknown }).counts,
    ),
    { images: 0, videos: 0 },
  );
  await cdp.detach();
});

test('settings wait for the panel and mode-specific controls to appear', async (t) => {
  const page = await settingsPage(t);
  await page.evaluate(() => {
    const trigger = document.querySelector<HTMLButtonElement>(
      '[aria-label="Settings trigger"]',
    )!;
    trigger.onclick = (): void => {
      setTimeout(() => {
        document.querySelector<HTMLElement>('#settings')!.hidden = false;
      }, 100);
    };
    const resolution = document.querySelector<HTMLElement>(
      '[data-group="resolution"]',
    )!.parentElement!;
    resolution.hidden = true;
    const video = [
      ...document.querySelectorAll<HTMLElement>('[role=radio]'),
    ].find((element) => element.textContent === 'Video')!;
    const select = video.onclick;
    video.onclick = (event): void => {
      select?.call(video, event);
      setTimeout(() => {
        resolution.hidden = false;
      }, 150);
    };
  });
  assert.equal(
    await applyGenerationSettings(page, {
      kind: 'video',
      model: 'Omni 1.1 Flash',
      aspect: '9:16',
      resolution: '720p',
      duration: 8,
    }),
    12,
  );
  assert.equal(
    await page
      .locator('[data-group="resolution"][aria-checked=true]')
      .innerText(),
    '720p',
  );
});

test('consecutive takes wait for delayed panel closure before reopening settings', async (t) => {
  const page = await settingsPage(t);
  await page.evaluate(() => {
    const settings = document.querySelector<HTMLElement>('#settings')!;
    const trigger = document.querySelector<HTMLButtonElement>(
      '[aria-label="Settings trigger"]',
    )!;
    trigger.onclick = (): void => {
      settings.hidden = !settings.hidden;
    };
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape') return;
        event.stopImmediatePropagation();
        setTimeout(() => {
          settings.hidden = true;
        }, 100);
      },
      true,
    );
  });
  for (const kind of ['image', 'video', 'image'] as const) {
    assert.equal(
      await applyGenerationSettings(page, {
        kind,
        model: kind === 'image' ? 'Nano Banana Pro' : 'Omni 1.1 Flash',
        aspect: '9:16',
      }),
      kind === 'image' ? 0 : 12,
    );
    assert.equal(await page.locator('#settings').isVisible(), false);
  }
  assert.deepEqual(
    await page.evaluate(
      () =>
        (
          globalThis as typeof globalThis & {
            counts: { images: number; videos: number };
          }
        ).counts,
    ),
    { images: 0, videos: 0 },
  );
});

test('missing Image mode fails before any generation is submitted', async (t) => {
  const page = await settingsPage(t);
  await page
    .getByRole('radio', { name: 'Image', exact: true, includeHidden: true })
    .evaluate((element) => element.remove());
  await assert.rejects(
    applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    { code: 'flow_setting_missing', notSubmitted: true },
  );
  assert.deepEqual(
    await page.evaluate(
      () =>
        (
          globalThis as typeof globalThis & {
            counts: { images: number; videos: number };
          }
        ).counts,
    ),
    { images: 0, videos: 0 },
  );
});

test('missing settings trigger reports a confirmed pre-send failure', async (t) => {
  const page = await settingsPage(t);
  await page
    .getByRole('button', { name: 'Settings trigger', exact: true })
    .evaluate((element) => element.remove());
  await assert.rejects(
    applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    { code: 'flow_settings_unavailable', notSubmitted: true },
  );
  assert.deepEqual(
    await page.evaluate(
      () => (window as unknown as { counts: unknown }).counts,
    ),
    { images: 0, videos: 0 },
  );
});

test('a panel close failure preserves the original settings error', async (t) => {
  const page = await settingsPage(t);
  await page.evaluate(() => {
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') event.stopImmediatePropagation();
      },
      true,
    );
  });
  await assert.rejects(
    applyGenerationSettings(page, {
      kind: 'image',
      model: 'Unavailable model',
      aspect: '9:16',
    }),
    { code: 'flow_model_unavailable', notSubmitted: true },
  );
});

test('settings trigger closes the Flow panel when Escape is consumed by a focused control', async (t) => {
  const page = await settingsPage(t);
  await page.evaluate(() => {
    const settings = document.querySelector<HTMLElement>('#settings')!;
    document.querySelector<HTMLButtonElement>(
      '[aria-label="Settings trigger"]',
    )!.onclick = (): void => {
      settings.hidden = !settings.hidden;
    };
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') event.stopImmediatePropagation();
      },
      true,
    );
  });
  assert.equal(
    await applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    0,
  );
  assert.equal(await page.locator('#settings').isVisible(), false);
});

test('a confirmed quote cannot proceed when the settings panel remains open', async (t) => {
  const page = await settingsPage(t);
  await page.evaluate(() => {
    document.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') event.stopImmediatePropagation();
      },
      true,
    );
  });
  await assert.rejects(
    applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    { code: 'flow_settings_close_unconfirmed', notSubmitted: true },
  );
});
