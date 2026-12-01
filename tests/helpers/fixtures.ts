import { test as base, expect, type Page } from '@playwright/test';

export type Theme = 'dark' | 'light';
export const THEMES: readonly Theme[] = ['dark', 'light'];

/** Frozen values for deterministic screenshots (CLAUDE.md §7). */
export const FROZEN_TIME = '2026-12-01T23:28:00+05:30';
export const FROZEN_LOAD_MS = 600;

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

/** Freeze the clock (Date only, timers keep running) and stub the speed proof to 600 ms. */
export async function freeze(page: Page): Promise<void> {
  await page.clock.setFixedTime(new Date(FROZEN_TIME));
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
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('load');
}

/** Wait until all finite animations have finished (infinite loops are ignored). */
export async function settle(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity,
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
