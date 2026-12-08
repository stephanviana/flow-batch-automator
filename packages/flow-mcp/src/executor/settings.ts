import { setTimeout as delay } from 'node:timers/promises';
import type { Locator, Page } from 'playwright-core';
import { imageModelLabels, type FlowSettings } from '@flow-batch/protocol';
import { generationModelName } from './model-catalog.js';
import { ExecutionError } from './errors.js';
import { ensureBrowserRendering } from './browser-visibility.js';
import {
  FLOW_ACTION_TIMEOUT_MS,
  FLOW_CONTROL_READY_TIMEOUT_MS,
} from './timing.js';

export interface GenerationSettings {
  kind: 'image' | 'video';
  model: string;
  modelKey?: string;
  aspect: '9:16' | '16:9';
  duration?: number;
  resolution?: '360p' | '720p';
}

export function imageModelName(model: FlowSettings['imageModel']): string {
  return imageModelLabels[model];
}

export function videoSettings(flow: FlowSettings): GenerationSettings {
  if (
    flow.videoModel.startsWith('abra_i2v_') ||
    flow.videoModel === 'macaron_cookie_i2v_8s'
  )
    return {
      kind: 'video',
      model: flow.videoModel.startsWith('abra_')
        ? 'Omni 1.1 Flash'
        : 'Omni 1.2 Flash',
      modelKey: flow.videoModel,
      aspect: flow.aspect,
      duration:
        flow.videoModel === 'macaron_cookie_i2v_8s'
          ? 8
          : Number(flow.videoModel.split('_')[2]?.replace('s', '')),
      resolution: flow.videoModel.endsWith('_360p') ? '360p' : '720p',
    };
  if (flow.videoModel === 'veo_3_1_i2v_lite')
    return {
      kind: 'video',
      model: 'Veo 3.1 - Lite',
      modelKey: flow.videoModel,
      aspect: flow.aspect,
    };
  if (
    ['veo_3_1_i2v_s_fast_portrait_ultra', 'veo_3_1_i2v_s_portrait'].includes(
      flow.videoModel,
    )
  ) {
    if (flow.aspect !== '9:16')
      throw new ExecutionError(
        'flow_model_unsupported',
        'Este modelo de vídeo registrado exige proporção 9:16.',
        true,
      );
    return {
      kind: 'video',
      model: flow.videoModel.includes('fast')
        ? 'Veo 3.1 - Fast'
        : 'Veo 3.1 - Quality',
      modelKey: flow.videoModel,
      aspect: flow.aspect,
    };
  }
  throw new ExecutionError(
    'flow_model_unsupported',
    'O modelo registrado não é suportado por este executor. Os parâmetros não foram alterados.',
    true,
  );
}

async function isRadioSelected(target: Locator): Promise<boolean> {
  if (await target.isChecked().catch(() => false)) return true;
  return target.evaluate((element) => {
    const ariaChecked = element.getAttribute('aria-checked');
    if (ariaChecked !== null) return ariaChecked === 'true';
    const ariaSelected = element.getAttribute('aria-selected');
    if (ariaSelected !== null) return ariaSelected === 'true';
    const ariaPressed = element.getAttribute('aria-pressed');
    if (ariaPressed !== null) return ariaPressed === 'true';
    return element.getAttribute('data-state') === 'checked';
  });
}

async function waitForSetting(
  target: Locator,
  name: string,
  missingCode = 'flow_setting_missing',
): Promise<void> {
  await target
    .waitFor({ state: 'visible', timeout: FLOW_CONTROL_READY_TIMEOUT_MS })
    .catch(() => {
      throw new ExecutionError(
        missingCode,
        `A interface não oferece a opção registrada: ${name}.`,
        true,
      );
    });
}

async function selectRadio(
  target: Locator,
  name: string,
  missingCode = 'flow_setting_missing',
): Promise<void> {
  await waitForSetting(target, name, missingCode);
  if (await isRadioSelected(target)) return;
  await target.click({ timeout: FLOW_ACTION_TIMEOUT_MS });
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    if (await isRadioSelected(target)) return;
    await delay(50);
  }
  throw new ExecutionError(
    'flow_setting_unconfirmed',
    `A configuração (${name}) não foi confirmada na interface.`,
    true,
  );
}

async function radio(page: Page, name: string): Promise<void> {
  const target = page.getByRole('radio', { name, exact: true });
  await selectRadio(target, name);
}

async function aspectRatio(
  page: Page,
  aspect: GenerationSettings['aspect'],
): Promise<void> {
  const legacy = page.getByRole('radio', { name: aspect, exact: true });
  const trigger = page.getByRole('button', { name: /^Aspect ratio:/ });
  await waitForSetting(legacy.or(trigger).first(), aspect);
  if (await legacy.isVisible()) return selectRadio(legacy, aspect);
  const selected = page.getByRole('button', {
    name: `Aspect ratio: ${aspect}`,
    exact: true,
  });
  if (await selected.isVisible()) return;
  await trigger.click({ timeout: FLOW_ACTION_TIMEOUT_MS });
  const choice = page.getByRole('menuitemradio', {
    name: new RegExp(`^${aspect}(?:\\s|$)`),
  });
  await waitForSetting(choice, aspect);
  await choice.click({ timeout: FLOW_ACTION_TIMEOUT_MS });
  await selected.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {
    throw new ExecutionError(
      'flow_setting_unconfirmed',
      `A configuração (${aspect}) não foi confirmada na interface.`,
      true,
    );
  });
}

async function closeSettings(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  const deadline = Date.now() + 5000;
  const escapeDeadline = Date.now() + 500;
  let toggled = false;
  while (Date.now() < deadline) {
    const visible = await Promise.all(
      ['Image', 'Video'].map((name) =>
        page.getByRole('radio', { name, exact: true }).count(),
      ),
    );
    if (visible.every((count) => count === 0)) return;
    if (!toggled && Date.now() >= escapeDeadline) {
      toggled = true;
      await page
        .getByRole('button', { name: 'Settings trigger', exact: true })
        .click({ timeout: 2000 })
        .catch(() => {});
    }
    await delay(50);
  }
  throw new ExecutionError(
    'flow_settings_close_unconfirmed',
    'O fechamento das configurações não foi confirmado. Confira o painel do Flow antes de continuar.',
    true,
  );
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function modelMatches(label: string, expected: string): boolean {
  const normalized = label
    .replace(/^[^A-Za-z]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (normalized === expected) return true;
  return new RegExp(
    `^${escapeRegex(expected)}\\s+Leaving\\s+[A-Za-z]+\\s+\\d+$`,
  ).test(normalized);
}

async function model(page: Page, name: string): Promise<void> {
  const trigger = page.getByRole('button', {
    name: 'Select model family',
    exact: true,
  });
  await trigger.click();
  const choices = page.getByRole('menuitem');
  await choices
    .first()
    .waitFor({ state: 'visible', timeout: FLOW_CONTROL_READY_TIMEOUT_MS })
    .catch(() => {});
  const labels = await choices.allTextContents();
  const indices = labels
    .map((label, index) => (modelMatches(label, name) ? index : -1))
    .filter((index) => index >= 0);
  if (indices.length !== 1)
    throw new ExecutionError(
      'flow_model_unavailable',
      `O modelo registrado ${name} não está disponível. Nenhum modelo substituto foi selecionado.`,
      true,
    );
  await choices.nth(indices[0]!).click();
  if (!(await trigger.innerText()).includes(name))
    throw new ExecutionError(
      'flow_model_unconfirmed',
      'A interface não confirmou o modelo selecionado. Nenhuma geração será enviada.',
      true,
    );
}

export async function applyGenerationSettings(
  page: Page,
  settings: GenerationSettings,
  signal?: AbortSignal,
): Promise<number> {
  const expectedModel = await generationModelName(
    page,
    settings.kind,
    settings.model,
    settings.modelKey,
    signal,
  );
  await ensureBrowserRendering(page);
  await page
    .getByRole('button', { name: 'Settings trigger', exact: true })
    .click({ timeout: FLOW_ACTION_TIMEOUT_MS })
    .catch(() => {
      throw new ExecutionError(
        'flow_settings_unavailable',
        'O painel de configurações não pôde ser aberto. Nenhuma geração desta etapa foi enviada.',
        true,
      );
    });
  let confirmed = false;
  try {
    await radio(page, settings.kind === 'image' ? 'Image' : 'Video');
    if (settings.kind === 'video') await radio(page, 'Frames');
    await model(page, expectedModel);
    await aspectRatio(page, settings.aspect);
    if (settings.resolution) {
      const resolution = page.getByRole('radio', {
        name: new RegExp(`^${settings.resolution}(?:\\s|$)`),
      });
      await selectRadio(
        resolution,
        settings.resolution,
        'flow_resolution_missing',
      );
    }
    if (settings.duration) await radio(page, `${settings.duration}s`);
    await radio(page, 'x1');
    const quote = page.getByRole('link', { name: /^\d[\d,]*\s+credits?$/ });
    if ((await quote.count()) !== 1)
      throw new ExecutionError(
        'flow_quote_missing',
        'Não foi possível conferir o custo na interface. Nenhuma geração foi enviada.',
        true,
      );
    const credits = Number((await quote.innerText()).replace(/[^\d]/g, ''));
    if (!Number.isSafeInteger(credits) || credits < 0)
      throw new ExecutionError(
        'flow_quote_invalid',
        'O custo não foi confirmado.',
        true,
      );
    confirmed = true;
    return credits;
  } finally {
    if (confirmed) await closeSettings(page);
    else await closeSettings(page).catch(() => {});
  }
}
