import { Buffer } from 'node:buffer';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

process.env.PLAYWRIGHT_BROWSERS_PATH ??= resolve('.cache', 'browsers');
const directory = resolve('shared', 'branding');
const svg = await readFile(resolve(directory, 'app-icon.svg'), 'utf8');
const sizes = [16, 24, 32, 48, 64, 128, 256];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  await page.setContent(
    `<style>html,body{margin:0;background:transparent}svg{display:block;width:100vw;height:100vh}</style>${svg}`,
  );
  const frames = [];
  for (const size of [...sizes, 512]) {
    await page.setViewportSize({ width: size, height: size });
    const png = await page.screenshot({ type: 'png', omitBackground: true });
    if (size === 512) await writeFile(resolve(directory, 'app-icon.png'), png);
    else frames.push({ size, png });
  }
  const table = Buffer.alloc(6 + frames.length * 16);
  table.writeUInt16LE(1, 2);
  table.writeUInt16LE(frames.length, 4);
  let offset = table.length;
  frames.forEach(({ size, png }, index) => {
    const entry = 6 + index * 16;
    table[entry] = size === 256 ? 0 : size;
    table[entry + 1] = size === 256 ? 0 : size;
    table.writeUInt16LE(1, entry + 4);
    table.writeUInt16LE(32, entry + 6);
    table.writeUInt32LE(png.length, entry + 8);
    table.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  await writeFile(
    resolve(directory, 'app-icon.ico'),
    Buffer.concat([table, ...frames.map(({ png }) => png)]),
  );
  console.log(
    'Ícones gerados a partir do SVG: PNG 512 px e ICO com sete resoluções (16 a 256 px).',
  );
} finally {
  await browser.close();
}
