import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { composerText, exactPrompt } from '../src/executor/prompt.js';
import { attachImage } from '../src/executor/tiles.js';
import { inspectSession, openExistingProject } from '../src/session.js';
import { PROJECT } from './generation-fixture.js';

test('prompt supports renamed rich editors and native textareas with other editors present', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const prompt = '  Primeiro\n\nÚltimo  ';
  for (const editor of [
    '<section style="white-space:pre-wrap;min-height:30px" contenteditable="true" role="textbox" aria-label="Prompt"></section>',
    '<textarea aria-label="Prompt"></textarea>',
  ]) {
    await page.setContent(`<input aria-label="Editable text">${editor}
      <div contenteditable="true" role="textbox" aria-label="Chat"></div>
      <div contenteditable="true" hidden></div>`);
    await exactPrompt(page, prompt);
    assert.equal(
      await page
        .getByRole('textbox', { name: 'Prompt', exact: true })
        .evaluate(composerText),
      prompt,
    );
    assert.equal(
      await page
        .getByRole('textbox', { name: 'Chat', exact: true })
        .textContent(),
      '',
    );
  }
});

test('ambiguous visible editors stop before writing', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(
    '<textarea>Draft one</textarea><textarea>Draft two</textarea>',
  );
  await assert.rejects(exactPrompt(page, 'Replacement'), /forma única/);
  assert.equal(
    await page.locator('textarea').first().inputValue(),
    'Draft one',
  );
});

test('session detects renamed editor and preserves textarea drafts before navigation', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.route('**/*', (route) =>
    route.fulfill({
      body: '<html lang="en"><textarea aria-label="Prompt"></textarea></html>',
      contentType: 'text/html',
    }),
  );
  await page.goto(`https://flow.google.com/project/${PROJECT}`);
  assert.equal((await inspectSession(page)).phase, 'ready');
  await page.locator('textarea').fill('Preserve this draft');
  await assert.rejects(
    openExistingProject(page, 'another-project'),
    /Preserve/,
  );
  assert.equal(
    await page.locator('textarea').inputValue(),
    'Preserve this draft',
  );
});

test('frame selection works by exact media ID with no visible grid thumbnail', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(`<button aria-label="Start" onclick="document.querySelector('[role=listbox]').hidden=false">Start</button>
    <div role="listbox" aria-label="Asset list" hidden>
      <button role="option" data-media-id="other">Repeated title</button>
      <button role="option" data-media-id="confirmed-image" onclick="this.parentElement.hidden=true;document.body.dataset.selected=this.dataset.mediaId">Repeated title</button>
    </div>`);
  await attachImage(page, 'confirmed-image', true);
  assert.equal(
    await page.locator('body').getAttribute('data-selected'),
    'confirmed-image',
  );
});
