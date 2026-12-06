import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import { chromium, type Page } from 'playwright-core';
import { applyGenerationSettings } from '../src/executor/settings.js';
import { generationHtml } from './generation-fixture.js';

interface AspectMenuFixture {
  selected: '9:16' | '16:9';
  choices?: string[];
  confirmSelection?: boolean;
}

async function aspectMenuPage(
  t: TestContext,
  fixture: AspectMenuFixture,
): Promise<Page> {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(generationHtml());
  await page.evaluate(({ selected, choices, confirmSelection }) => {
    document.querySelector('[data-group="aspect"]')!.parentElement!.remove();
    const settings = document.querySelector('#settings')!;
    const trigger = document.createElement('button');
    const update = (value: string): void => {
      trigger.textContent = value;
      trigger.setAttribute('aria-label', `Aspect ratio: ${value}`);
    };
    update(selected);
    trigger.setAttribute('aria-haspopup', 'menu');
    const menu = document.createElement('div');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    for (const label of choices ?? ['9:16 Stories', '16:9 Widescreen']) {
      const option = document.createElement('button');
      option.setAttribute('role', 'menuitemradio');
      option.setAttribute('aria-checked', String(label.startsWith(selected)));
      option.textContent = label;
      option.onclick = (): void => {
        if (confirmSelection !== false) update(label.split(' ')[0]!);
        // Angular removes the menu and its selected item after the click.
        menu.remove();
      };
      menu.append(option);
    }
    trigger.onclick = (): void => {
      menu.hidden = false;
    };
    settings.append(trigger, menu);
  }, fixture);
  return page;
}

async function assertNoGenerations(page: Page): Promise<void> {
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
}

test('image settings select 9:16 Stories from the Flow aspect menu', async (t) => {
  const page = await aspectMenuPage(t, { selected: '16:9' });
  assert.equal(
    await applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    0,
  );
  assert.equal(
    await page
      .getByRole('button', {
        name: 'Aspect ratio: 9:16',
        exact: true,
        includeHidden: true,
      })
      .count(),
    1,
  );
  assert.equal(await page.locator('#settings').isVisible(), false);
  await assertNoGenerations(page);
});

test('video settings select 16:9 Widescreen from the Flow aspect menu', async (t) => {
  const page = await aspectMenuPage(t, { selected: '9:16' });
  assert.equal(
    await applyGenerationSettings(page, {
      kind: 'video',
      model: 'Veo 3.1 - Lite',
      aspect: '16:9',
    }),
    12,
  );
  assert.equal(
    await page
      .getByRole('button', {
        name: 'Aspect ratio: 16:9',
        exact: true,
        includeHidden: true,
      })
      .count(),
    1,
  );
  await assertNoGenerations(page);
});

test('an already confirmed aspect does not need an available menu item', async (t) => {
  const page = await aspectMenuPage(t, { selected: '9:16', choices: [] });
  assert.equal(
    await applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    0,
  );
  await assertNoGenerations(page);
});

test('a similar ratio cannot replace a missing registered aspect', async (t) => {
  const page = await aspectMenuPage(t, {
    selected: '16:9',
    choices: ['9:160 Unsupported', '1:1 Profile'],
  });
  await assert.rejects(
    applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    { code: 'flow_setting_missing', notSubmitted: true },
  );
  await assertNoGenerations(page);
});

test('an aspect menu click must be confirmed by the displayed selection', async (t) => {
  const page = await aspectMenuPage(t, {
    selected: '16:9',
    confirmSelection: false,
  });
  await assert.rejects(
    applyGenerationSettings(page, {
      kind: 'image',
      model: 'Nano Banana Pro',
      aspect: '9:16',
    }),
    { code: 'flow_setting_unconfirmed', notSubmitted: true },
  );
  await assertNoGenerations(page);
});
