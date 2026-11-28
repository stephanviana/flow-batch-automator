import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { TestContext } from 'node:test';
import { chromium, type Page } from 'playwright-core';
import { flowExecuteSchema, type FlowExecute } from '@flow-batch/protocol';
import { ProfileBrowser } from '../src/browser.js';
import { BrowserTakeExecutor } from '../src/executor/take.js';
import {
  PROJECT,
  SOURCE,
  GENERATED,
  PNG,
  MP4,
  OPERATION,
  generationHtml,
  envelope,
} from './generation-fixture.js';

export interface RpcRequestRecord {
  rpcId: string;
  payload: unknown[];
  at: string | null;
}
export interface RpcFixture {
  page: Page;
  browser: ProfileBrowser;
  home: string;
  destination: string;
  requests: RpcRequestRecord[];
  executor: BrowserTakeExecutor;
}

function imageRecord(mediaId: string, asb = false): unknown[] {
  const details = Array<unknown>(14).fill(null);
  details[13] = asb
    ? `https://flow.google.com/asb/${mediaId}-file`
    : `https://flow-content.google/image/${mediaId}`;
  return [
    mediaId,
    PROJECT,
    `${mediaId}-operation`,
    null,
    null,
    null,
    mediaId === 'reference-image'
      ? [null, [null, null, null, details[13], 0], [768, 1376]]
      : [details, null, [768, 1376]],
  ];
}
export function rpcImageEnvelope(
  rpcId: string,
  ids: string[],
  asb = false,
): string {
  return `)]}'\n${JSON.stringify([['wrb.fr', rpcId, JSON.stringify(ids.map((id) => imageRecord(id, asb)))]])}`;
}

export async function rpcFixture(
  t: TestContext,
  credits = 12,
  withoutGrid = false,
): Promise<RpcFixture> {
  const home = await mkdtemp(join(tmpdir(), 'flow-rpc-browser-'));
  const destination = join(home, 'output');
  const previous = process.env.FLOW_BROWSER_DOWNLOADS_DIR;
  process.env.FLOW_BROWSER_DOWNLOADS_DIR = destination;
  const context = await chromium.launchPersistentContext(
    join(home, 'chrome-profile'),
    {
      headless: true,
      args: ['--remote-debugging-port=0'],
    },
  );
  const requests: RpcRequestRecord[] = [];
  let generated = false;
  let uploaded = false;
  await context.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === 'https://flow-content.google')
      return route.fulfill({
        contentType: 'video/mp4',
        body: MP4,
        headers: {
          'Access-Control-Allow-Origin': 'https://flow.google.com',
          'Access-Control-Allow-Credentials': 'true',
        },
      });
    if (url.origin !== 'https://flow.google.com') return route.abort();
    if (url.pathname.startsWith('/asb/'))
      return route.fulfill({ contentType: 'image/png', body: PNG });
    if (!url.pathname.endsWith('/batchexecute'))
      return route.fulfill({
        contentType: 'text/html',
        body: generationHtml(credits),
      });
    const parameters = new URLSearchParams(route.request().postData() ?? '');
    const rpcId = url.searchParams.get('rpcids')!;
    const wire = parameters.has('f.req')
      ? (JSON.parse(parameters.get('f.req')!)[0][0] as unknown[])
      : [rpcId, '[]'];
    assert.equal(wire[0], rpcId);
    const payload = JSON.parse(String(wire[1])) as unknown[];
    requests.push({ rpcId, payload, at: parameters.get('at') });
    let body = envelope(rpcId);
    if (rpcId === 'ogiZ0b') generated = true;
    if (rpcId === 'maseQ') uploaded = true;
    if (rpcId === 'Zzl0ze')
      body = rpcImageEnvelope(
        rpcId,
        [
          SOURCE,
          ...(uploaded ? ['reference-image'] : []),
          ...(generated ? [GENERATED] : []),
        ],
        withoutGrid,
      );
    if (rpcId === 'as29s')
      body =
        payload[0] === OPERATION
          ? envelope(rpcId)
          : rpcImageEnvelope(rpcId, [String(payload[0])]);
    return route.fulfill({ contentType: 'application/json', body });
  });
  const page = context.pages()[0]!;
  await page.goto(`https://flow.google.com/project/${PROJECT}`);
  await page.evaluate(installRpcSession);
  if (withoutGrid) await installIndependentPicker(page);
  const browser = new ProfileBrowser({
    home,
    profile: join(home, 'chrome-profile'),
    executable: undefined,
  });
  assert.ok(await browser.connect());
  t.after(async () => {
    await browser.disconnect();
    await context.close();
    await rm(home, { recursive: true, force: true });
    if (previous === undefined) delete process.env.FLOW_BROWSER_DOWNLOADS_DIR;
    else process.env.FLOW_BROWSER_DOWNLOADS_DIR = previous;
  });
  return {
    page,
    browser,
    home,
    destination,
    requests,
    executor: new BrowserTakeExecutor(browser, home),
  };
}

async function installIndependentPicker(page: Page): Promise<void> {
  await page.locator('#grid').evaluate((grid) => grid.replaceChildren());
  await page.addScriptTag({
    content: `
    window.selectedImages=[];
    window.assetIds=['${SOURCE}'];
    window.image=id=>window.assetIds.push(id);
    window.showPicker=()=>{
      const picker=document.querySelector('#picker');picker.replaceChildren();
      for(const id of window.assetIds){
        const option=document.createElement('button');option.setAttribute('role','option');
        option.innerHTML='<img src="https://lh3.googleusercontent.com/asb/'+id+'-file=w200">Repeated title';
        option.onclick=()=>{window.selectedImages.push(id);picker.hidden=true;};picker.append(option);
      }
      picker.hidden=false;
    };
  `,
  });
}

export function installRpcSession(): void {
  Object.assign(window, {
    WIZ_global_data: {
      SNlM0e: 'SYNTHETIC_PRIVATE_AT',
      cfb2h: 'fixture-build',
      FdrFJe: 'fixture-session',
    },
  });
}

export async function browserCommand(
  home: string,
  reuse = false,
): Promise<FlowExecute> {
  const command = flowExecuteSchema.parse({
    type: 'flow-execute',
    taskId: randomUUID(),
    attemptId: randomUUID(),
    attemptNumber: 1,
    original: {
      imagePrompt: '  imagem __CAPTCHA__\noriginal',
      videoPrompt: 'Vídeo __CAPTCHA__\n\ncom  espaços.',
      copy: 'Fala.',
    },
    flow: {
      projectId: PROJECT,
      driver: 'browser-ui',
      seed: null,
      maxVideoCredits: 25,
      imageModel: 'GEM_PIX_2',
      videoModel: 'abra_i2v_8s',
      aspect: '9:16',
      reference: {
        assetId: randomUUID(),
        name: 'product.png',
        mime: 'image/png',
        bytes: PNG.byteLength,
        sha256: createHash('sha256').update(PNG).digest('hex'),
      },
      output: {
        root: 'Flow',
        directory: 'Videos/product--factory--rpc',
        filename: '01-Gancho.mp4',
      },
      approval: {
        approvedAt: Date.now(),
        imageGenerations: reuse ? 0 : 1,
        videoGenerations: 1,
      },
      ...(reuse ? { imageSourceTaskKey: randomUUID() } : {}),
    },
    ...(reuse
      ? { sourceImage: { taskId: randomUUID(), mediaId: SOURCE } }
      : {}),
  });
  await mkdir(join(home, 'references'), { recursive: true });
  await writeFile(
    join(home, 'references', `${command.flow.reference.assetId}.bin`),
    PNG,
  );
  return command;
}
