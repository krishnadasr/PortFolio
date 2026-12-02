import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Browser, Page, TestInfo } from '@playwright/test';
import { PNG } from 'pngjs';
import { useLocalFonts } from '../../design/tools/shoot-references';
import { type Match, diffPngs, sampleStyles, styleMismatches } from '../helpers/compare';
import { FIXTURES_URL, THEMES, expect, freeze, revealAll, test } from '../helpers/fixtures';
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
const DECIDED_MASKS: Record<string, { ref: string; site: string; why: string }> = {
  'HomeMobile.light.hero': {
    ref: 'section:has(h1) > div[style*="aspect-ratio"]',
    site: '.hero__card',
    why: 'avatar card (FR-36)',
  },
};

/**
 * How I work step states, owner decision 2026-12-02 (week-2 DECISIONS #13, closed in week-3 #1):
 * style parity checks the decided colour/weight per state, not the board's opacity-only states.
 * The board draws every name in --text 600 and every text in --muted; the build lights the active
 * step's text in --soft, dims the upcoming names to --muted, and sets non-active names to 500.
 */
function hiwStates(theme: 'dark' | 'light'): Record<string, string> {
  const [text, muted, soft] =
    theme === 'dark'
      ? ['rgb(242, 240, 235)', 'rgb(163, 161, 168)', 'rgb(201, 199, 204)']
      : ['rgb(20, 20, 22)', 'rgb(94, 92, 99)', 'rgb(58, 56, 63)'];
  const why = 'owner decision #13: states by colour and weight (week-3 DECISIONS #1)';
  return {
    [`"Wireframes, then a visual design you approve." color: board ${muted} vs build ${soft}`]: why,
    [`"Build" color: board ${text} vs build ${muted}`]: why,
    ['"Plan" font-weight: board 600 vs build 500']: why,
    ['"Build" font-weight: board 600 vs build 500']: why,
  };
}

/**
 * Style-parity mismatches the owner approved, by exact text. Reported as annotations; any other
 * mismatch in the section still fails.
 */
const APPROVED_STYLES: Record<string, Record<string, string>> = {
  'Home.dark.how-i-work': hiwStates('dark'),
  'Home.light.how-i-work': {
    ...hiwStates('light'),
    // docs/week-2/DECISIONS.md #14, PR #2.
    '"02" color: board rgb(245, 181, 68) vs build rgb(154, 91, 0)':
      'active step number uses --acc: board amber on the light background is 1.7:1 (WCAG AA)',
  },
};

const FAIL = 0.03;
const WARN = 0.01;

interface SectionSpec {
  name: string;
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

const INTRO_DESKTOP: SectionSpec[] = [
  {
    name: 'about',
    ref: '#about',
    site: '#about',
    texts: [
      '01 — ABOUT',
      'I design and build websites that load fast, rank well and turn visitors into customers.',
      '[Bio paragraph 1 — your background and what you love about building for the web.]',
      '[Bio paragraph 2 — how you work: clear plans, design first, honest timelines.]',
      '[X]+',
      'Years building for the web',
      '[9X]',
      'Average Lighthouse score',
    ],
  },
  {
    name: 'recruiters',
    ref: '#recruiters',
    site: '#recruiters',
    texts: [
      'FOR RECRUITERS',
      'Everything you need in 10 seconds.',
      'LOOKING FOR',
      '[Frontend / Angular role]',
      'CORE STACK',
      'Angular · TypeScript · SCSS',
      'Download resume ↓',
      'Copy email',
    ],
  },
  {
    name: 'services',
    ref: '#services',
    site: '#services',
    texts: [
      '03 — SERVICES',
      'What I can build for you',
      // The numerals are generated content in the build (decorative).
      ['01', '@.svc__row.is-open .svc__n'],
      '[Business websites]',
      '−',
      '[One-line outcome: a fast site that brings you enquiries.]',
      'WHAT YOU GET',
      '[5–8 pages] · SEO setup · Analytics · Contact form · 30 days support',
      'TYPICAL TIMELINE',
      '[2–4 weeks]',
      'STARTING FROM',
      '[₹ XX,XXX]',
      'Start this project',
      ['02', '@.svc__row:nth-child(2) .svc__n'],
      '[Web apps]',
      '[Dashboards, portals and tools]',
      '+',
      'Frontend',
      'Angular · TypeScript · Signals/RxJS · SCSS · HTML/CSS',
    ],
  },
];

const INTRO_MOBILE: SectionSpec[] = [
  {
    name: 'about',
    ref: 'section:has(h2)',
    site: '#about',
    texts: [
      '01 — ABOUT',
      'I build websites that load fast, rank well and turn visitors into customers.',
      '[Bio paragraph — background and how you work.]',
      '[X]+',
      'Years on the web',
      'Sites shipped',
      'Plan — goals and how the site earns',
      'FOR RECRUITERS',
      'LOOKING FOR',
      'Download resume ↓',
    ],
  },
  {
    name: 'services',
    ref: 'section:has(h2):nth-of-type(4)',
    site: '#services',
    texts: [
      '03 — SERVICES',
      'What I can build for you',
      ['01', '@.svc__row.is-open .svc__n'],
      '[Business websites]',
      '[5–8 pages] · SEO setup · Analytics · Contact form · 30 days support',
      'TIMELINE',
      '[2–4 weeks]',
      'FROM',
      '[₹ XX,XXX]',
      '[Web apps]',
      '[SEO-ready sites]',
      'Frontend',
      'Angular · TypeScript · Signals · SCSS',
    ],
  },
];

const HOW_I_WORK: SectionSpec = {
  name: 'how-i-work',
  ref: 'section:has(h3)',
  site: '#how-i-work',
  texts: [
    'HOW I WORK',
    'Five steps. No surprises.',
    'STEP 2 OF 5 · LIGHTS UP AS YOU SCROLL',
    // passed · active · upcoming (one row per state)
    '01',
    'Plan',
    'Goals, audience and how the site will earn.',
    '02',
    'Design',
    'Wireframes, then a visual design you approve.',
    '03',
    'Build',
    'Clean Angular code, fast by default.',
  ],
};

const KIND_DESKTOP: SectionSpec = {
  name: 'kind-words',
  ref: 'section:has(figure)',
  site: '#kind-words',
  texts: [
    '04 — KIND WORDS',
    'What clients say',
    '[LOGO]',
    '“[A real quote from a client about the result you delivered.]”',
    '[Client name]',
    '[Role, Company]',
  ],
};

const KIND_MOBILE: SectionSpec = {
  name: 'kind-words',
  ref: 'section:has(figure)',
  site: '#kind-words',
  texts: [
    '04 — KIND WORDS',
    '“[A real quote from a client about the result.]”',
    '[Client name] · [Role, Company]',
  ],
};

/** Put the build in the board's frozen state: Work active in the nav (scroll-spy), at the top of the page. */
async function boardState(page: Page, desktop: boolean, base = ''): Promise<void> {
  await freeze(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/`);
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

async function openBoard(browser: Browser, page: Page, board: string): Promise<{ ref: Page; close: () => Promise<void> }> {
  const ctx = await browser.newContext({ viewport: page.viewportSize(), reducedMotion: 'reduce', deviceScaleFactor: 1 });
  const ref = await ctx.newPage();
  await useLocalFonts(ref);
  await ref.goto(pathToFileURL(join(REF_HTML, `${board}.html`)).href);
  await ref.evaluate(() => document.fonts.ready);
  return { ref, close: () => ctx.close() };
}

/** Pixel diff + style parity for each spec; returns failures, writes diff/compare PNGs and notes. */
async function compareSections(
  page: Page,
  ref: Page,
  board: string,
  site: Record<string, PNG>,
  specs: SectionSpec[],
  info: TestInfo,
): Promise<string[]> {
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
      info.annotations.push({ type: 'masked', description: `${board} ${s.name}: ${mask.why}` });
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
    const approved = APPROVED_STYLES[`${board}.${s.name}`] ?? {};
    for (const m of mism) {
      const why = approved[m];
      if (why) info.annotations.push({ type: 'approved-style', description: `${board} ${s.name}: ${m} — ${why}` });
      else failures.push(`${s.name}: ${m}`);
    }
  }
  writeFileSync(
    join(OUT, `${board}.${specs.map((x) => x.name).join('+')}.json`),
    JSON.stringify(info.annotations.filter((a) => a.type !== 'note'), null, 2),
  );
  return failures;
}

for (const theme of THEMES) {
  test.describe(`design fidelity · ${theme}`, () => {
    test.use({ theme });

    test('header, hero and footer match the board', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      await boardState(page, desktop);
      const site = await crop(page);
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, desktop ? DESKTOP : MOBILE, info);
      await close();
      expect(failures).toEqual([]);
    });

    test('About, For recruiters and Services match the board (row 01 open)', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      await boardState(page, desktop);
      const site = await crop(page);
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, desktop ? INTRO_DESKTOP : INTRO_MOBILE, info);
      await close();
      expect(failures).toEqual([]);
    });

    // WEEK-2-PLAN Task 9.2: header → Work (incl. the marquee), and Recruiters → end of Services.
    test('full page: header to Work and Recruiters to the end of Services', async ({ page }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      await boardState(page, desktop);
      const sitePng = PNG.sync.read(await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
      const refPng = PNG.sync.read(readFileSync(join(REF_PNG, `${board}.png`)));
      const refBoxes = (JSON.parse(readFileSync(join(REF_PNG, 'sections.json'), 'utf8')) as Record<string, SectionBox[]>)[board] ?? [];
      const siteBoxes = (await page.evaluate(SECTION_SCRIPT)) as SectionBox[];
      const siteWork = await page.evaluate(() => document.getElementById('work')?.getBoundingClientRect().top ?? 0);
      const box = (list: SectionBox[], name: string) => list.find((b) => b.name === name);
      const width = refPng.width;
      const regions: [string, Rect | undefined, Rect | undefined][] = [
        ['top', { x: 0, y: 0, width, height: box(refBoxes, desktop ? 'work' : 'selected-work')?.y ?? 0 }, { x: 0, y: 0, width, height: siteWork }],
      ];
      if (desktop) {
        const span = (list: SectionBox[]) => {
          const a = box(list, 'recruiters');
          const b = box(list, 'services');
          return a && b ? { x: 0, y: a.y, width, height: b.y + b.height - a.y } : undefined;
        };
        regions.push(['recruiters-services', span(refBoxes), span(siteBoxes)]);
      }
      mkdirSync(OUT, { recursive: true });
      const failures: string[] = [];
      for (const [name, r, s2] of regions) {
        if (!r || !s2) {
          failures.push(`${name}: region not found`);
          continue;
        }
        const { ratio, sideBySide } = diffPngs(cropPng(refPng, r), cropPng(sitePng, s2));
        writeFileSync(join(OUT, `${board}.page-${name}.compare.png`), PNG.sync.write(sideBySide));
        const pct = `${(ratio * 100).toFixed(2)} %`;
        info.annotations.push({ type: ratio > WARN ? 'warn' : 'diff', description: `${board} page ${name}: ${pct}` });
        if (ratio > FAIL) failures.push(`page ${name}: pixel diff ${pct} > 3 %`);
      }
      writeFileSync(join(OUT, `${board}.page.json`), JSON.stringify(info.annotations, null, 2));
      expect(failures).toEqual([]);
    });

    test('How I work matches the board at "step 2 of 5"', async ({ browser }, info) => {
      test.skip(info.project.name !== 'design-1440', 'desktop board only (mobile: compact list in About)');
      // Scroll-driven state needs motion on. 1200 px tall so the whole section is in view with row 2
      // at the centre: a clip screenshot, no full-page capture that would resize the viewport.
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1 });
      await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
      const page = await ctx.newPage();
      await freeze(page, { clock: false });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await revealAll(page);
      await page.evaluate(() => {
        const row = document.querySelectorAll<HTMLElement>('.hiw__row')[1];
        const r = row?.getBoundingClientRect();
        if (r) window.scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2);
      });
      await expect(page.locator('.hiw__status')).toHaveText('STEP 2 OF 5 · LIGHTS UP AS YOU SCROLL');
      await page.waitForTimeout(300);
      const box = await page.locator('#how-i-work').boundingBox();
      if (!box) throw new Error('no How I work section');
      const site = { 'how-i-work': PNG.sync.read(await page.screenshot({ clip: box, animations: 'allow', caret: 'hide' })) };
      const board = `Home.${theme}`;
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, [HOW_I_WORK], info);
      await close();
      await ctx.close();
      expect(failures).toEqual([]);
    });

    test('Kind words matches the board (fixture testimonials)', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      await boardState(page, desktop, FIXTURES_URL);
      const site = await crop(page);
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, [desktop ? KIND_DESKTOP : KIND_MOBILE], info);
      await close();
      expect(failures).toEqual([]);
    });
  });
}
