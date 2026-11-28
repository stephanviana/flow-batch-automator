import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { exactPrompt, composerText } from '../src/executor/prompt.js';

test('composer waits for delayed editor initialization and settled text without changing the prompt', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent('<div id="root"></div>');
  await page.evaluate(() => {
    setTimeout(() => {
      const editor = document.createElement('div');
      editor.className = 'ProseMirror';
      editor.contentEditable = 'true';
      editor.style.whiteSpace = 'pre-wrap';
      editor.style.minHeight = '40px';
      editor.addEventListener(
        'input',
        () => {
          const expected = editor.innerHTML;
          editor.textContent = 'Updating';
          setTimeout(() => {
            editor.innerHTML = expected;
          }, 200);
        },
        { once: true },
      );
      document.querySelector('#root')!.append(editor);
    }, 150);
  });
  const text = 'Original com  espaços.\n\nOutro parágrafo.';
  await exactPrompt(page, text);
  assert.equal(await page.locator('.ProseMirror').evaluate(composerText), text);
});

test('composer preserves blank lines, spaces and paragraph breaks without relying on rendered layout', async (t) => {
  const browser = await chromium.launch({ headless: true });
  t.after(() => browser.close());
  const page = await browser.newPage();
  await page.setContent(
    '<div class="ProseMirror" contenteditable="true" style="white-space:pre-wrap"></div>',
  );
  const composer = page.locator('.ProseMirror');
  for (const text of [
    'First\n\nThird with  spaces.',
    '\nLeading and trailing\n',
    'Single\nline break',
  ]) {
    await exactPrompt(page, text);
    assert.equal(await composer.evaluate(composerText), text);
  }
  await composer.evaluate((element) => {
    element.innerHTML =
      '<p>First</p><p><br class="ProseMirror-trailingBreak"></p><p>Third<br>fourth</p>';
  });
  assert.equal(await composer.evaluate(composerText), 'First\n\nThird\nfourth');
  await composer.evaluate((element) => {
    element.addEventListener('input', () => {
      element.textContent = 'Changed by editor';
    });
  });
  await assert.rejects(exactPrompt(page, 'Original'), /não preservou/);
});
