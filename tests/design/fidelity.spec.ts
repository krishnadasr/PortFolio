import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { useLocalFonts } from '../../design/tools/shoot-references';
import { type Match, diffPngs, sampleStyles, styleMismatches } from '../helpers/compare';
import { THEMES, expect, freeze, test } from '../helpers/fixtures';
import { type Rect, cropPng } from '../helpers/png';
import { SECTION_SCRIPT, type SectionBox } from '../helpers/sections';

const REF_HTML = resolve('design/reference/html');
const REF_PNG = resolve('design/reference/png');
const OUT = resolve('tests/.tmp/design-compare'); // outside test-results, which each run clears
/**
 * Deviations already decided in CLAUDE.md §7 (and logged in docs/week-1/DECISIONS.md): the region is
 * blanked in both images before the pixel diff. FR-36 wins over the HomeMobile light board, which still
 * draws plain glasses; tests/e2e/hero.spec.ts asserts the sunglasses instead.
 */
const DECIDED_MASKS: Record<string, { ref: string; site: string }> = {
  'HomeMobile.light.hero': { ref: 'section:has(h1) > div[style*="aspect-ratio"]', site: '.hero__card' },
};

const FAIL = 0.03;
const WARN = 0.01;

interface SectionSpec {
  name: 'header' | 'hero' | 'footer';
  ref: string;
  site: string;
  texts: Match[];
}

const DESKTOP: SectionSpec[] = [
  {
    name: 'header',
    ref: 'header',
    site: 'header.hdr',
    texts: ['YN', '[Your Name]', 'About', 'Work', 'Services', 'Notes', 'Contact', 'Hire me'],
  },
  {
    name: 'hero',
    ref: 'section:has(h1)',
    site: 'section.hero',
    texts: [
      'Open to freelance projects & full-time roles',
      '[Your Name]',
      'Web developer building fast, revenue-ready websites and web apps that earn.',
      // The build wraps the label in a span (inline on mobile, display: contents on desktop).
      ['Hire me for a project →', '@.hero__cta'],
      ['I’m hiring ↓', '@.hero__cta--2'],
      'THIS PAGE LOADED IN 0.6 s · MEASURED IN YOUR BROWSER',
      'GITHUB ↗ · LINKEDIN ↗',
      '<angular />',
      'Lighthouse 100',
      'LCP 0.9s ✓',
    ],
  },
  {
    name: 'footer',
    ref: 'footer',
    site: 'footer.ftr',
    texts: [
      'NOW · Building [X]',
      'Learning [Y]',
      'Reading [Z]',
      ['[Your Name]', '@.ftr__name'],
      '© 2026 [Your Name] · Built with Angular · Press ⌘K anywhere',
      'Privacy',
      'GitHub',
      'LinkedIn',
      'Back to top ↑',
    ],
  },
];

const MOBILE: SectionSpec[] = [
  { name: 'header', ref: 'header', site: 'header.hdr', texts: ['YN', '[Your Name]'] },
  {
    name: 'hero',
    ref: 'section:has(h1)',
    site: 'section.hero',
    texts: [
      'Open to freelance & full-time',
      '[Your Name]',
      'Web developer building fast, revenue-ready websites that earn.',
      // The build wraps the label in a span (inline on mobile, display: contents on desktop).
      ['Hire me for a project →', '@.hero__cta'],
      ['I’m hiring ↓', '@.hero__cta--2'],
      // The board freezes 0.7 s; tests stub the measurement to 600 ms.
      ['LOADED IN 0.7 s · YOUR BROWSER', 'LOADED IN 0.6 s · YOUR BROWSER'],
    ],
  },
  {
    name: 'footer',
    ref: 'footer',
    site: 'footer.ftr',
    texts: [
      'NOW · Building [X] · Learning [Y]',
      ['[Your Name]', '@.ftr__name'],
      '© 2026 [Your Name] · Privacy · Back to top ↑',
    ],
  },
];

/** Put the build in the board's frozen state: Work active in the nav (scroll-spy), at the top of the page. */
async function boardState(page: Page, desktop: boolean): Promise<void> {
  await freeze(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.proof')).toHaveClass(/is-ready/);
  if (desktop) {
    await page.evaluate(() => {
      const el = document.getElementById('work');
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.3);
    });
    await expect(page.locator('.hdr__nav [aria-current="true"]')).toHaveText('Work');
    // Hold the scroll-spy state: the spy updates in rAF, so park rAF before returning to the top.
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
      window.scrollTo(0, 0);
    });
    await page.waitForFunction(() => scrollY === 0);
  }
}

async function boxIn(page: Page, section: string, sel: string): Promise<Rect | null> {
  return page.evaluate(
    ({ section, sel }) => {
      const s = document.querySelector(section)?.getBoundingClientRect();
      const e = document.querySelector(sel)?.getBoundingClientRect();
      return s && e ? { x: e.left - s.left, y: e.top - s.top, width: e.width, height: e.height } : null;
    },
    { section, sel },
  );
}

function blank(png: PNG, r: Rect): void {
  for (let y = Math.max(0, Math.round(r.y)); y < Math.min(png.height, Math.round(r.y + r.height)); y++)
    for (let x = Math.max(0, Math.round(r.x)); x < Math.min(png.width, Math.round(r.x + r.width)); x++)
      png.data.fill(128, (y * png.width + x) * 4, (y * png.width + x) * 4 + 4);
}

async function crop(page: Page): Promise<Record<string, PNG>> {
  const png = PNG.sync.read(await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
  const boxes = (await page.evaluate(SECTION_SCRIPT)) as SectionBox[];
  return Object.fromEntries(boxes.map((b) => [b.name, cropPng(png, b)]));
}

for (const theme of THEMES) {
  test.describe(`design fidelity · ${theme}`, () => {
    test.use({ theme });

    test('header, hero and footer match the board', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      const specs = desktop ? DESKTOP : MOBILE;

      await boardState(page, desktop);
      const site = await crop(page);

      const refCtx = await browser.newContext({ viewport: page.viewportSize(), reducedMotion: 'reduce', deviceScaleFactor: 1 });
      const ref = await refCtx.newPage();
      await useLocalFonts(ref);
      await ref.goto(pathToFileURL(join(REF_HTML, `${board}.html`)).href);
      await ref.evaluate(() => document.fonts.ready);

      mkdirSync(OUT, { recursive: true });
      const failures: string[] = [];
      for (const s of specs) {
        const refPng = PNG.sync.read(readFileSync(join(REF_PNG, `${board}.${s.name}.png`)));
        const sitePng = site[s.name];
        if (!sitePng) {
          failures.push(`${s.name}: section not found in the build`);
          continue;
        }
        const mask = DECIDED_MASKS[`${board}.${s.name}`];
        if (mask) {
          const [rb, sb] = [await boxIn(ref, s.ref, mask.ref), await boxIn(page, s.site, mask.site)];
          expect(rb && sb, `mask boxes for ${board}.${s.name}`).toBeTruthy();
          if (rb) blank(refPng, rb);
          if (sb) blank(sitePng, sb);
          info.annotations.push({ type: 'masked', description: `${board} ${s.name}: avatar card (FR-36)` });
        }
        const { ratio, diff, sideBySide } = diffPngs(refPng, sitePng);
        writeFileSync(join(OUT, `${board}.${s.name}.diff.png`), PNG.sync.write(diff));
        writeFileSync(join(OUT, `${board}.${s.name}.compare.png`), PNG.sync.write(sideBySide));
        const pct = `${(ratio * 100).toFixed(2)} %`;
        info.annotations.push({ type: ratio > WARN ? 'warn' : 'diff', description: `${board} ${s.name}: ${pct}` });
        if (ratio > FAIL) failures.push(`${s.name}: pixel diff ${pct} > 3 %`);

        const refTexts = s.texts.map((t) => (Array.isArray(t) ? t[0] : t));
        const siteTexts = s.texts.map((t) => (Array.isArray(t) ? t[1] : t));
        const mism = styleMismatches(await sampleStyles(ref, s.ref, refTexts), await sampleStyles(page, s.site, siteTexts));
        failures.push(...mism.map((m) => `${s.name}: ${m}`));
      }
      writeFileSync(
        join(OUT, `${board}.json`),
        JSON.stringify(info.annotations.filter((a) => a.type !== 'note'), null, 2),
      );
      await refCtx.close();
      expect(failures).toEqual([]);
    });
  });
}
