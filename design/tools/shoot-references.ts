// Screenshots every rendered board (design/reference/html, see render-boards.mjs) at its manifest
// width with reduced motion and fonts loaded → design/reference/png/<page>.png, plus one PNG per
// section (<page>.<section>.png) cropped from the full-page shot.
//
// The boards load Geist from Google Fonts; requests are answered with the same self-hosted
// variable woff2 the site uses, so the references are offline and font-identical to the build.
import { chromium, type Page } from '@playwright/test';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';
import { cropPng } from '../../tests/helpers/png';
import { SECTION_SCRIPT, type SectionBox } from '../../tests/helpers/sections';

const root = resolve(import.meta.dirname, '..');
const htmlDir = join(root, 'reference', 'html');
const pngDir = join(root, 'reference', 'png');

interface Entry {
  board: string;
  theme: string | null;
  file: string;
  width: number;
  height: number;
}

const fontCss = (() => {
  const b64 = (f: string) => readFileSync(resolve(root, '..', 'public', 'fonts', f)).toString('base64');
  return [
    `@font-face{font-family:'Geist';font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64('geist.woff2')}) format('woff2')}`,
    `@font-face{font-family:'Geist Mono';font-weight:100 900;font-display:block;src:url(data:font/woff2;base64,${b64('geist-mono.woff2')}) format('woff2')}`,
  ].join('\n');
})();

/** Route board font requests to the local files; anything else external is blocked. */
export async function useLocalFonts(page: Page): Promise<void> {
  await page.route(/^https?:\/\//, (route) => {
    const url = route.request().url();
    if (url.includes('fonts.googleapis.com/css') && url.includes('Geist'))
      return route.fulfill({ contentType: 'text/css', body: fontCss });
    return route.abort();
  });
}

async function main(): Promise<void> {
  const manifest = JSON.parse(readFileSync(join(htmlDir, 'manifest.json'), 'utf8')) as Entry[];
  rmSync(pngDir, { recursive: true, force: true });
  mkdirSync(pngDir, { recursive: true });
  const browser = await chromium.launch();
  const index: Record<string, SectionBox[]> = {};
  for (const e of manifest) {
    const ctx = await browser.newContext({
      viewport: { width: e.width, height: Math.min(e.height, 900) },
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    await useLocalFonts(page);
    await page.goto(pathToFileURL(join(htmlDir, e.file)).href);
    await page.evaluate(() => document.fonts.ready);
    const base = e.file.replace(/\.html$/, '');
    const full = await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' });
    writeFileSync(join(pngDir, `${base}.png`), full);
    const boxes = (await page.evaluate(SECTION_SCRIPT)) as SectionBox[];
    index[base] = boxes;
    const png = PNG.sync.read(full);
    for (const b of boxes) writeFileSync(join(pngDir, `${base}.${b.name}.png`), PNG.sync.write(cropPng(png, b)));
    await ctx.close();
  }
  await browser.close();
  writeFileSync(join(pngDir, 'sections.json'), JSON.stringify(index, null, 2) + '\n');
  const count = readdirSync(pngDir).filter((f) => f.endsWith('.png')).length;
  console.log(`Shot ${manifest.length} boards → ${count} PNGs in ${pngDir}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
