import type { Page } from 'playwright-core';
import { ExecutionError } from './errors.js';
import { setTimeout as delay } from 'node:timers/promises';
import { promptEditor } from '../composer.js';
import { FLOW_ACTION_TIMEOUT_MS, FLOW_PROMPT_SETTLE_MS } from './timing.js';

// Read editing structure, not layout: innerText adds extra blank lines around
// browser-created divs, while textContent drops paragraph boundaries entirely.
export function composerText(element: HTMLElement): string {
  if (element instanceof HTMLTextAreaElement) return element.value;
  const block = (node: Node): boolean =>
    node instanceof HTMLElement &&
    /^(P|DIV|H[1-6]|LI|BLOCKQUOTE)$/.test(node.tagName);
  const read = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
    if (node instanceof HTMLBRElement) {
      if (
        node.classList.contains('ProseMirror-trailingBreak') ||
        (node.nextSibling && block(node.nextSibling)) ||
        node.parentNode?.childNodes.length === 1
      )
        return '';
      return '\n';
    }
    return [...node.childNodes]
      .map((child, index, siblings) => {
        const boundary =
          index > 0 && (block(child) || block(siblings[index - 1]!));
        return (boundary ? '\n' : '') + read(child);
      })
      .join('');
  };
  return read(element);
}

export async function exactPrompt(page: Page, text: string): Promise<void> {
  const composer = await promptEditor(page);
  await composer.fill(text, { timeout: FLOW_ACTION_TIMEOUT_MS });
  const deadline = Date.now() + FLOW_PROMPT_SETTLE_MS;
  while (Date.now() < deadline) {
    if ((await composer.evaluate(composerText)) === text) return;
    await delay(100);
  }
  throw new ExecutionError(
    'prompt_changed',
    'A interface não preservou o texto preparado. Nenhuma geração será enviada com texto diferente.',
    true,
  );
}
