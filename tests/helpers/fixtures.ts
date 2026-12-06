import { test as base, expect, type Page } from '@playwright/test';

export type Theme = 'dark' | 'light';
export const THEMES: readonly Theme[] = ['dark', 'light'];

/** Frozen values for deterministic screenshots (CLAUDE.md §7). */
export const FROZEN_TIME = '2026-12-01T23:28:00+05:30';
export const FROZEN_LOAD_MS = 600;
/** `npm run build:fixtures` served by the second Playwright web server (test-only content). */
export const FIXTURES_URL = 'http://localhost:4301';
/** Turnstile stand-in: renders nothing and returns Cloudflare's documented test token. */
export const TURNSTILE_STUB =
  'window.turnstile={render(el,o){setTimeout(()=>o.callback("XXXX.DUMMY.TOKEN.XXXX"),50);return "w1"},reset(){}}';

interface Fixtures {
  /** Theme stored in localStorage before every navigation; null leaves storage alone. */
  theme: Theme | null;
  /** Console errors/warnings and page errors collected during the test (asserted empty at the end). */
  consoleProblems: string[];
}

export const test = base.extend<Fixtures>({
  theme: ['dark', { option: true }],
  consoleProblems: async ({}, use) => use([]),
  page: async ({ page, theme, consoleProblems }, use) => {
    // Tests never reach a third party: Turnstile (loaded when Contact comes near) is a stub that
    // passes at once with Cloudflare's dummy token. Suites that inspect it route it themselves.
    await page.route(/challenges\.cloudflare\.com/, (r) =>
      r.fulfill({ contentType: 'text/javascript', body: TURNSTILE_STUB }),
    );
    if (theme) {
      await page.addInitScript((t) => {
        try {
          localStorage.setItem('theme', t);
        } catch {
          /* about:blank has no storage */
        }
      }, theme);
    }
    page.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning')
        consoleProblems.push(`${m.type()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => consoleProblems.push(`pageerror: ${e.message}`));
    await use(page);
    expect(consoleProblems, 'no console errors or warnings').toEqual([]);
  },
});

export { expect };

/** Drop expected console lines (only for tests that provoke them on purpose). */
export function allowConsole(problems: string[], pattern: RegExp): void {
  for (let i = problems.length - 1; i >= 0; i--)
    if (pattern.test(problems[i] ?? '')) problems.splice(i, 1);
}

/**
 * Freeze the clock (Date only, timers keep running) and stub the speed proof to 600 ms.
 * `clock: false` keeps Date running: GSAP's ticker reads Date.now, so a frozen clock stalls every
 * tween (suites that check the page with the motion layer running use it).
 */
export async function freeze(page: Page, opts: { clock?: boolean } = {}): Promise<void> {
  if (opts.clock !== false) await page.clock.setFixedTime(new Date(FROZEN_TIME));
  await page.addInitScript((ms) => {
    const real = performance.getEntriesByType.bind(performance);
    performance.getEntriesByType = ((type: string) =>
      type === 'navigation'
        ? [
            {
              entryType: 'navigation',
              startTime: 0,
              loadEventEnd: ms,
              domContentLoadedEventEnd: ms / 2,
            },
          ]
        : real(type)) as typeof performance.getEntriesByType;
  }, FROZEN_LOAD_MS);
}

/** Navigate and wait until fonts are loaded and the hero has settled. */
export async function open(page: Page, path = '/'): Promise<void> {
  // Leaving a page mid-prefetch makes Firefox report the aborted @defer chunks as console warnings
  // from the old document; let a page that is already open finish loading first.
  if (page.url() !== 'about:blank') await page.waitForLoadState('networkidle');
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('load');
}

/**
 * Wait until all finite time-based animations have finished. Infinite loops are ignored, and so are
 * scroll-driven animations (How I work): they follow the scroll position and never finish in time.
 */
export async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState !== 'running' ||
          a.effect?.getComputedTiming().iterations === Infinity ||
          !(a.timeline instanceof DocumentTimeline),
      ),
  );
}

export function isTouch(projectName: string): boolean {
  return projectName.startsWith('mobile') || projectName === 'design-390';
}

/** Board breakpoint: < 1024 px renders the HomeMobile layout. */
export function isMobileLayout(width: number): boolean {
  return width < 1024;
}

/**
 * Bring every `pfReveal` element to its end state: wait for the motion layer (when motion is
 * allowed), scroll through the page, return to the top and wait until nothing is hidden.
 */
export async function revealAll(page: Page): Promise<void> {
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!reduced)
    await page.waitForFunction(() => document.documentElement.dataset['motion'] === 'ready');
  const pass = () =>
    page.evaluate(async () => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
        window.scrollTo(0, y);
        await wait(60);
      }
      window.scrollTo(0, 0);
    });
  const allShown = () =>
    page.waitForFunction(
      () =>
        [...document.querySelectorAll<HTMLElement>('[pfreveal], [pfreveal] > *')].every(
          (e) => e.style.opacity === '' && e.style.transform === '',
        ),
      undefined,
      { timeout: 5000 },
    );
  // Sections that hydrate on viewport (Work, Contact) can finish after a fast pass has gone back to
  // the top; their reveal then (rightly) waits to be scrolled to. Scroll through again, up to 3 times.
  for (let i = 0; ; i++) {
    await pass();
    try {
      await allShown();
      break;
    } catch (e) {
      if (i === 2) throw e;
    }
  }
  await page.waitForFunction(() => scrollY === 0);
}
