import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Browser, Page, TestInfo } from '@playwright/test';
import { PNG } from 'pngjs';
import { PROFILE } from '../../src/content/profile';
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
 * blanked in both images before the pixel diff. The avatar card on every Home board: the owner's
 * cartoon replaced the board's drawn avatar (owner decision 2026-12-10, week-5 DECISIONS #45);
 * tests/e2e/hero.spec.ts checks the image instead.
 */
const AVATAR_CARD = (ref: string) => ({ ref, site: '.hero__card', why: "avatar card (owner's cartoon)" });
const DESKTOP_CARD = 'section:has(h1) div[style*="aspect-ratio: 1 / 1.05"]';
const MOBILE_CARD = 'section:has(h1) > div[style*="aspect-ratio"]';
const DECIDED_MASKS: Record<string, { ref: string; site: string; why: string }> = {
  'Home.dark.hero': AVATAR_CARD(DESKTOP_CARD),
  'Home.light.hero': AVATAR_CARD(DESKTOP_CARD),
  'HomeMobile.dark.hero': AVATAR_CARD(MOBILE_CARD),
  'HomeMobile.light.hero': AVATAR_CARD(MOBILE_CARD),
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

// Fixture notes carry the board titles and reading times; the board's "[DATE]" is a real date here.
const NOTES_DESKTOP: SectionSpec = {
  name: 'notes',
  ref: '#notes',
  site: '#notes',
  texts: [
    '05 — NOTES',
    'Writing on speed, SEO and sites that sell',
    'All notes →',
    ['[DATE] · 5 MIN', '28 NOV 2026 · 5 MIN'],
    '[How I got a client site to load in under 1 second]',
    ['[DATE] · 7 MIN', '14 NOV 2026 · 7 MIN'],
    '[Angular SSG: a fast portfolio step by step]',
    ['[DATE] · 4 MIN', '30 OCT 2026 · 4 MIN'],
    '[5 SEO basics every small business site needs]',
  ],
};

const NOTES_MOBILE: SectionSpec = {
  name: 'notes',
  ref: 'section:has(> a > span + strong)',
  site: '#notes',
  texts: [
    '05 — NOTES',
    'Writing on speed, SEO and sites that sell',
    ['[DATE] · 5 MIN', '28 NOV 2026 · 5 MIN'],
    '[How I got a client site to load in under 1 second]',
    // HomeMobile draws notes 1 and 3; the build shows the 2 newest (week-4 DECISIONS #7).
    ['[DATE] · 4 MIN', '14 NOV 2026 · 7 MIN'],
    ['[5 SEO basics every small business site needs]', '[Angular SSG: a fast portfolio step by step]'],
  ],
};

// Board state: idle form, "A website" chosen, clock frozen at 11:28 PM (CLAUDE.md §7).
const CONTACT_DESKTOP: SectionSpec = {
  name: 'contact',
  ref: '#contact',
  site: '#contact',
  texts: [
    '06 — CONTACT',
    'Let’s build something that earns.',
    '11:28 PM',
    'Book a 15-min call',
    'Copy email',
    'LinkedIn',
    'GitHub',
    'WhatsApp',
    'Prefer writing? Send a message.',
    'Name',
    'Email',
    'A website',
    'A web app',
    'A landing page',
    'A full-time hire',
    'Message',
    'Send message →',
  ],
};

const CONTACT_MOBILE: SectionSpec = {
  name: 'contact',
  ref: 'section:has(form)',
  site: '#contact',
  texts: [
    '06 — CONTACT',
    'Let’s build something that earns.',
    '11:28 PM',
    'Book a 15-min call',
    'Name',
    'Email',
    'Message',
    'Send message →',
    'Email · copy',
    'LinkedIn',
    'GitHub',
    'WhatsApp',
  ],
};

const WORK_DESKTOP: SectionSpec = {
  name: 'work',
  ref: '#work',
  site: '#work',
  texts: [
    '02 — SELECTED WORK',
    'Projects I’ve shipped',
    'All',
    'Websites',
    'E-commerce',
    'Grid',
    'List',
    'FEATURED · WEB APP · [YEAR]',
    // The build's h3 holds the card's (stretched) link.
    ['[Project name]', '@.feat__title'],
    '[One line: the problem you solved and the result for the client.]',
    'LIGHTHOUSE [100]',
    'LCP [0.9s]',
    '[+X%] LEADS',
    'Angular · SCSS · Node.js',
    'Read case study →',
    '01',
    '[Project 2]',
    'LH [100]',
    '[Project 6]',
    'LH [99]',
    'View all projects →',
  ],
};

const WORK_MOBILE: SectionSpec = {
  name: 'selected-work',
  ref: 'section:has(button)',
  site: '#work',
  texts: [
    '02 — SELECTED WORK',
    'Projects I’ve shipped',
    'All',
    'Websites',
    'FEATURED · WEB APP · [YEAR]',
    '[Project name]',
    '[One-line result]',
    '[Project 2]',
    // HomeMobile labels card 3 a landing page; desktop/plan make [Project 3] a web app (CLAUDE.md §7).
    ['LANDING PAGE · [YEAR]', 'WEB APP · [YEAR]'],
    'Load more projects',
  ],
};

/**
 * Board values the placeholder projects do not carry (rule 6: no invented metrics; CLAUDE.md §7).
 * The test renders them as fixture content with the build's own markup and classes, so position and
 * style parity still run on them; the peek pills (no peeks yet) are masked.
 */
const WORK_BOARD_METRICS = {
  badges: [
    ['LIGHTHOUSE [100]', true],
    ['LCP [0.9s]', false],
    ['[+X%] LEADS', false],
  ],
  lighthouse: ['LH [100]', 'LH [98]', 'LH [100]', 'LH [96]', 'LH [99]'],
} as const;

async function workBoardContent(page: Page): Promise<void> {
  await page.evaluate((m) => {
    const pitch = document.querySelector('#work .feat__pitch');
    if (!pitch) throw new Error('no featured card');
    const scoped = (tag: string, cls: string, text = '') => {
      const el = document.createElement(tag);
      for (const a of pitch.getAttributeNames())
        if (a.startsWith('_ngcontent')) el.setAttribute(a, '');
      el.className = cls;
      el.textContent = text;
      return el;
    };
    const wrap = scoped('div', 'feat__badges');
    for (const [text, acc] of m.badges)
      wrap.append(scoped('span', acc ? 'badge badge--acc' : 'badge', text));
    pitch.after(wrap);
    document.querySelectorAll('#work .row__lh').forEach((el, i) => (el.textContent = m.lighthouse[i] ?? ''));
  }, WORK_BOARD_METRICS);
}

/** Board regions with no build counterpart yet (peek pills, the "FOLLOWS CURSOR" annotation): blanked in both images. */
const WORK_MASKS: Record<string, string[]> = {
  work: ['SNEAK PEEK · 0:08', '▶ PLAYING · 0:08 FOLLOWS CURSOR'],
  'selected-work': ['▶ PLAYS IN VIEW'],
};

async function textBoxes(page: Page, section: string, text: string): Promise<Rect[]> {
  return page.evaluate(
    ({ section, text }) => {
      const s = document.querySelector(section);
      if (!s) return [];
      const sb = s.getBoundingClientRect();
      const norm = (t: string) => t.replace(/\s+/g, ' ').trim();
      const hits = [...s.querySelectorAll('*')].filter((e): e is HTMLElement => e instanceof HTMLElement && norm(e.innerText) === text);
      return hits
        .filter((h) => !hits.some((o) => o !== h && h.contains(o)))
        .map((e) => {
          const r = e.getBoundingClientRect();
          return { x: r.left - sb.left - 2, y: r.top - sb.top - 2, width: r.width + 4, height: r.height + 4 };
        });
    },
    { section, text },
  );
}

// WEEK-3-PLAN Task 4: ProjectPage at 1440 vs the placeholder project page. The board's header is
// replaced by the global header (CLAUDE.md §7), so it is not compared.
const sec = (n: number) => `body > div > section:nth-of-type(${n})`;
const PROJECT_PAGE: (SectionSpec & { crop: string })[] = [
  {
    name: 'hero',
    ref: sec(1),
    site: '#pp-intro',
    crop: '#pp-intro',
    texts: [
      '← ALL WORK',
      'WEB APP · [YEAR] · [CLIENT]',
      '[Project name]',
      '[One sentence: what it is, who it’s for, and the result it delivered.]',
      'ROLE',
      '[Full-stack dev]',
      'TIMELINE',
      '[X weeks]',
      'TYPE',
      ['[Web app]', 'Web app'],
      'STACK',
      ['[Angular · Node]', 'Angular · SCSS · Node.js'],
      'Visit live site ↗',
      'Code ↗',
      'LIGHTHOUSE [100]',
      'LCP [0.9s]',
      'A11Y [100]',
    ],
  },
  {
    name: 'project-url-com-walkthrough-0-45-cc',
    ref: sec(2),
    site: '#pp-walkthrough',
    crop: '#pp-walkthrough',
    texts: [['[project-url.com]', 'example.com'], 'WALKTHROUGH · 0:45 · CC'],
  },
  {
    name: 'x-conversions-leads-0-9s-largest-paint-o',
    ref: sec(3),
    site: '#pp-results',
    crop: '#pp-results',
    texts: ['[+X%]', '[Conversions / leads]', '[0.9s]', '[Largest paint on mobile]', '[100]'],
  },
  {
    name: 'the-problem',
    ref: sec(4),
    site: '#pp-story',
    crop: '#pp-story',
    texts: [
      '01 — THE PROBLEM',
      '[What was broken or missing]',
      '[2–3 sentences in your own words.]',
      '03 — MY ROLE',
      'DESKTOP SCREENSHOT · CLICK TO ENLARGE',
      'MOBILE VIEW',
      'DETAIL',
      'Key features',
      '✦ [Feature 1]',
      'Tech stack',
      'Angular 22',
      'Cloudflare',
    ],
  },
  {
    name: 'previous-project-next-project',
    ref: sec(5),
    site: '#pp-nav',
    crop: '#pp-nav',
    texts: ['← PREVIOUS', ['[Project]', '[Project 6]'], 'NEXT →'],
  },
  {
    name: 'need-somethinglike-this',
    ref: sec(6),
    site: '.cta',
    crop: '.cta',
    texts: ['Need something like this?', 'Start a project →'],
  },
  {
    name: 'footer',
    ref: 'footer',
    site: '.ftr__slim',
    crop: '.ftr__slim',
    texts: ['© 2026 [Your Name]'],
  },
];

/**
 * Board values a placeholder project does not carry (rule 6): proof badges, results, and the
 * walkthrough's play button and pill (no walkthrough yet). Rendered as fixture content with the
 * components' own markup and scoped classes, so pixel and style parity run on them.
 */
async function projectBoardContent(page: Page): Promise<void> {
  await page.evaluate(() => {
    const add = (anchor: Element | null, where: InsertPosition, html: string) => {
      if (!anchor) throw new Error(`no anchor for ${html.slice(0, 40)}`);
      const scope = anchor.getAttributeNames().find((a) => a.startsWith('_ngcontent'));
      const tpl = document.createElement('template');
      tpl.innerHTML = html.trim();
      const el = tpl.content.firstElementChild as Element;
      for (const n of [el, ...el.querySelectorAll('*')]) if (scope) n.setAttribute(scope, '');
      anchor.insertAdjacentElement(where, el);
    };
    const badge = (t: string, acc = false) =>
      `<span class="pp__badge glass${acc ? ' pp__badge--acc' : ''}">${t}</span>`;
    add(
      document.querySelector('.pp__ctas'),
      'afterend',
      `<div class="pp__badges">${badge('LIGHTHOUSE [100]', true)}${badge('LCP [0.9s]')}${badge('CLS [0.01]')}${badge('A11Y [100]')}</div>`,
    );
    const result = (v: string, l: string) =>
      `<div class="pp__result"><span class="pp__num">${v}</span><span class="pp__num-label">${l}</span></div>`;
    add(
      document.getElementById('pp-walkthrough'),
      'afterend',
      `<section id="pp-results" class="pp__results"><div class="pp__results-inner">${result('[+X%]', '[Conversions / leads]')}${result('[0.9s]', '[Largest paint on mobile]')}${result('[100]', '[Lighthouse performance]')}</div></section>`,
    );
    const screen = document.querySelector('.wt__screen');
    add(
      screen,
      'beforeend',
      '<button type="button" class="wt__play"><svg width="30" height="30" viewBox="0 0 10 10"><path d="M3 1.5l6 3.5-6 3.5z"></path></svg></button>',
    );
    add(screen, 'afterend', '<span class="wt__pill glass">WALKTHROUGH · 0:45 · CC</span>');
  });
}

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
    for (const text of WORK_MASKS[s.name] ?? []) {
      const boxes = await textBoxes(ref, s.ref, text);
      expect(boxes.length, `mask "${text}" in ${board}.${s.name}`).toBeGreaterThan(0);
      for (const b of boxes) {
        blank(refPng, b);
        blank(sitePng, b);
      }
      info.annotations.push({ type: 'masked', description: `${board} ${s.name}: "${text}" (no peeks yet)` });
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
      // The board's nav lists Notes, which production hides until a note is published (rule 6).
      await boardState(page, desktop, FIXTURES_URL);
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

    test('Selected work matches the board (List view, row 1 hovered, preview shown)', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      let site: Record<string, PNG>;
      let cleanup = async () => undefined as void;
      if (desktop) {
        // Tall viewport: the whole section fits, so a real hover holds while it is captured.
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 1700 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
        await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
        const p = await ctx.newPage();
        await freeze(p);
        await p.goto('/');
        await p.evaluate(() => document.fonts.ready);
        await p.addStyleTag({ content: 'header.hdr { visibility: hidden !important; }' });
        const toWork = () =>
          p.evaluate(() => {
            const w = document.getElementById('work');
            if (w) window.scrollTo(0, w.getBoundingClientRect().top + scrollY);
          });
        // Work hydrates on viewport, and the board's metrics must go in after that (changing the
        // DOM first would break its hydration). A hover before hydration is not replayed, so each
        // retry leaves the list and enters row 1 again (a fresh pointerenter).
        const hoverRow1 = async () => {
          const list = await p.locator('#work .work__list').boundingBox();
          if (!list) throw new Error('no list');
          // Board: preview top-left at (44 %, 40 px) of the list; the build puts it at the cursor + (24, −24).
          const at = { x: list.x + list.width * 0.44 - 24, y: list.y + 64 };
          await expect(async () => {
            await p.mouse.move(at.x, list.y - 40);
            await p.mouse.move(at.x, at.y);
            await expect(p.locator('pf-work-preview')).toHaveCSS('opacity', '1', { timeout: 500 });
          }).toPass({ timeout: 10_000 });
        };
        await toWork();
        await hoverRow1(); // hydrated
        await p.mouse.move(5, 5);
        await workBoardContent(p);
        await toWork();
        await hoverRow1();
        await p.waitForTimeout(400);
        const box = await p.locator('#work').boundingBox();
        if (!box) throw new Error('no work section');
        site = { work: PNG.sync.read(await p.screenshot({ clip: box, animations: 'disabled', caret: 'hide' })) };
        page = p;
        cleanup = () => ctx.close();
      } else {
        await boardState(page, false);
        const crops = await crop(page);
        site = { 'selected-work': crops['work'] as PNG };
      }
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, [desktop ? WORK_DESKTOP : WORK_MOBILE], info);
      await close();
      await cleanup();
      expect(failures).toEqual([]);
    });

    test('project page matches ProjectPage (placeholder project, 1440)', async ({ page, browser }, info) => {
      test.skip(info.project.name !== 'design-1440', 'desktop board only');
      await freeze(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/work/project-name');
      await page.evaluate(() => document.fonts.ready);
      await projectBoardContent(page);
      const png = PNG.sync.read(await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
      const site: Record<string, PNG> = {};
      for (const s of PROJECT_PAGE) {
        const r = await page.evaluate((sel) => {
          const b = document.querySelector(sel)?.getBoundingClientRect();
          return b ? { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height } : null;
        }, s.crop);
        if (r) site[s.name] = cropPng(png, r);
      }
      const board = `ProjectPage.${theme}`;
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, PROJECT_PAGE, info);
      await close();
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

    test('Contact matches the board (idle form, "A website", 11:28 PM)', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      await boardState(page, desktop);
      await page.locator('#contact').scrollIntoViewIfNeeded();
      await expect(page.locator('.ct__clock')).toHaveText('11:28 PM');
      if (desktop) await page.locator('.ct__chip:has(input[value="website"])').click();
      else await page.locator('#ct-type').selectOption('website');
      // No focus ring in the capture (the board draws the idle state).
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.evaluate(() => window.scrollTo(0, 0));
      const site = await crop(page);
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, [desktop ? CONTACT_DESKTOP : CONTACT_MOBILE], info);
      await close();
      expect(failures).toEqual([]);
    });

    test('Notes matches the board (fixture notes)', async ({ page, browser }, info) => {
      const desktop = info.project.name === 'design-1440';
      const board = `${desktop ? 'Home' : 'HomeMobile'}.${theme}`;
      await boardState(page, desktop, FIXTURES_URL);
      const site = await crop(page);
      const { ref, close } = await openBoard(browser, page, board);
      const failures = await compareSections(page, ref, board, site, [desktop ? NOTES_DESKTOP : NOTES_MOBILE], info);
      await close();
      expect(failures).toEqual([]);
    });
  });
}

// CommandMenu board (dark, 1440): the panel only. The board's backdrop is a mock page, so the
// build's backdrop is not compared. Empty query (WEEK-4-PLAN Task 3); the input box is masked
// (board: "co" typed over the unfiltered list), and so is row 6, which is "GitHub" on the board
// and the next GO TO entry in the build (the board's list is cut at six rows).
test('⌘K menu matches the CommandMenu board (empty query, input masked)', async ({ page, browser }, info) => {
  test.skip(info.project.name !== 'design-1440', 'the board is drawn at 1440 only');
  await freeze(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.hdr__search').click();
  await expect(page.locator('pf-command-menu dialog')).toBeVisible();
  const { ref, close } = await openBoard(browser, page, 'CommandMenu');
  const [refSel, siteSel] = ['[role="dialog"]', '.cm__panel'];
  const shoot = async (p: Page, sel: string) => {
    const box = await p.locator(sel).boundingBox();
    expect(box, sel).toBeTruthy();
    return { png: PNG.sync.read(await p.screenshot({ clip: box ?? undefined, animations: 'disabled', caret: 'hide' })), box };
  };
  const [r, s] = [await shoot(ref, refSel), await shoot(page, siteSel)];
  expect(Math.round(s.box?.height ?? 0), 'panel height').toBe(Math.round(r.box?.height ?? 0));
  const masks: [string, string][] = [
    [`${refSel} input`, `${siteSel} input`],
    [`${refSel} > div:nth-child(2) > div:nth-child(8)`, `${siteSel} [role="group"]:nth-child(2) [role="option"]:nth-child(4)`],
  ];
  for (const [rm, sm] of masks) {
    const [rb, sb] = [await boxIn(ref, refSel, rm), await boxIn(page, siteSel, sm)];
    expect(rb && sb, `mask ${rm} / ${sm}`).toBeTruthy();
    if (rb) blank(r.png, rb);
    if (sb) blank(s.png, sb);
  }
  mkdirSync(OUT, { recursive: true });
  const { ratio, diff, sideBySide } = diffPngs(r.png, s.png);
  writeFileSync(join(OUT, 'CommandMenu.diff.png'), PNG.sync.write(diff));
  writeFileSync(join(OUT, 'CommandMenu.compare.png'), PNG.sync.write(sideBySide));
  info.annotations.push({ type: ratio > WARN ? 'warn' : 'diff', description: `CommandMenu: ${(ratio * 100).toFixed(2)} %` });
  const texts: (string | [string, string])[] = ['ESC', 'ACTIONS', 'GO TO', '☏', '◐', 'T', 'G C', 'G W', '↵', '◐ Switch to light theme', '→ Contact', '↑↓ MOVE · ↵ OPEN',
    // The size claim is the real chunk size (WEEK-4-PLAN: above 3.5 KB the label shows it; DECISIONS #36).
    ['LOADS ONLY WHEN OPENED · ~3 KB', `LOADS ONLY WHEN OPENED · ~${PROFILE.commandMenu.sizeKb} KB`]];
  const pick = (i: 0 | 1) => texts.map((t) => (Array.isArray(t) ? t[i] : t));
  const failures = styleMismatches(await sampleStyles(ref, refSel, pick(0)), await sampleStyles(page, siteSel, pick(1)));
  await close();
  if (ratio > FAIL) failures.push(`pixel diff ${(ratio * 100).toFixed(2)} % > 3 %`);
  expect(failures).toEqual([]);
});
