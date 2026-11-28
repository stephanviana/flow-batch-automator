import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromium } from 'playwright-core';
import { composerText, exactPrompt } from '../src/executor/prompt.js';
import { attachImage } from '../src/executor/tiles.js';
import { observeVideo } from '../src/executor/video.js';
import { inspectSession, openExistingProject } from '../src/session.js';
import { prepareFrame } from '../src/executor/image.js';
import { browserCommand, rpcFixture } from './rpc-fixture.js';
import { PROJECT, OPERATION } from './generation-fixture.js';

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

test('UI submission is performed once and confirmed through read-only RPC without native status events', async (t) => {
  const fixture = await rpcFixture(t);
  let sends = 0;
  const result = await observeVideo(
    fixture.page,
    PROJECT,
    AbortSignal.timeout(30000),
    async () => {
      sends++;
      return OPERATION;
    },
  );
  assert.equal(sends, 1);
  assert.equal(result.operationId, OPERATION);
  assert.equal(result.video.mediaId, OPERATION);
  assert.ok(fixture.requests.length > 0);
  assert.ok(
    fixture.requests.every(({ rpcId }) =>
      ['jwpduf', 'Zzl0ze', 'as29s'].includes(rpcId),
    ),
  );
});

test('UI reuse confirms the saved image by read-only RPC while the grid is empty', async (t) => {
  const fixture = await rpcFixture(t);
  const command = await browserCommand(fixture.home, true);
  command.flow.driver = 'browser-ui';
  await fixture.page
    .locator('#grid')
    .evaluate((grid) => grid.replaceChildren());
  const frame = await prepareFrame(
    fixture.home,
    fixture.page,
    command,
    AbortSignal.timeout(10000),
    () => assert.fail('No generation may be submitted during reuse'),
    () => {},
    () => {},
  );
  assert.equal(frame.mediaId, command.sourceImage!.mediaId);
  assert.equal(
    frame.imageUrl,
    `https://flow-content.google/image/${frame.mediaId}`,
  );
  assert.ok(
    fixture.requests.every(({ rpcId }) => ['Zzl0ze', 'as29s'].includes(rpcId)),
  );
});

test('retired drivers stop before browser access, receipts or generation', async (t) => {
  const fixture = await rpcFixture(t);
  const command = await browserCommand(fixture.home, true);
  command.flow.driver = 'browser-rpc';
  const events: unknown[] = [];
  await fixture.executor.run(command, new AbortController().signal, (event) =>
    events.push(event),
  );
  assert.deepEqual(events, [
    {
      type: 'queue-progress',
      taskId: command.taskId,
      attemptId: command.attemptId,
      state: 'failed',
      error: {
        code: 'flow_driver_retired',
        message:
          'O transporte deste take foi descontinuado. Solicite uma substituição autorizada para o modo híbrido.',
        retryable: false,
        notSubmitted: true,
      },
    },
  ]);
  assert.equal(fixture.requests.length, 0);
});
