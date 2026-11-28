import type { Locator, Page } from 'playwright-core';
import { ExecutionError } from './executor/errors.js';
import { FLOW_ACTION_TIMEOUT_MS } from './executor/timing.js';

// Include native textareas and rich editors without depending on the editor library.
export const COMPOSER_SELECTOR =
  'textarea:not([readonly]):not([disabled]), [contenteditable="true"], [contenteditable="plaintext-only"]';

export function promptEditors(page: Page): Locator {
  return page.locator(COMPOSER_SELECTOR).filter({ visible: true });
}

export async function promptEditor(page: Page): Promise<Locator> {
  const editors = promptEditors(page);
  await editors
    .first()
    .waitFor({ state: 'visible', timeout: FLOW_ACTION_TIMEOUT_MS })
    .catch(() => {
      throw new ExecutionError(
        'composer_unavailable',
        'O editor de prompt não ficou disponível no prazo. Nenhuma geração foi enviada.',
        true,
      );
    });
  const named = editors.and(
    page.getByRole('textbox', {
      name: /prompt|describe.*(?:video|image)|what.*create/i,
    }),
  );
  if ((await named.count()) === 1) return named;
  if ((await editors.count()) === 1) return editors;
  throw new ExecutionError(
    'composer_ambiguous',
    'O compositor não foi identificado de forma única.',
    true,
  );
}

export async function hasPromptDraft(page: Page): Promise<boolean> {
  return promptEditors(page).evaluateAll((editors) =>
    editors.some((editor) => {
      const text =
        editor instanceof HTMLTextAreaElement
          ? editor.value
          : editor.textContent;
      return Boolean(text?.trim());
    }),
  );
}
