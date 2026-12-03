import type { Page, Request } from '@playwright/test';
import { THEMES, allowConsole, expect, isTouch, open, revealAll, test } from '../helpers/fixtures';

// WEEK-2-PLAN Task 1: lazy GSAP + ScrollTrigger + Lenis, reveal, anchor navigation.

type Kind = 'gsap' | 'lenis';

/** Classify the motion chunks by their content (file names are hashed). */
async function kindOf(req: Request): Promise<Kind | null> {
  if (!req.url().endsWith('.js')) return null;
  const body = (await (await req.response())?.text()) ?? '';
  if (/lenis-smooth|lenis-stopped/.test(body)) return 'lenis';
  // GSAP's internals (`_gsap`, GreenSock globals); the word "GSAP" alone also appears in the
  // FR-44 greeting copy in the main bundle.
  if (/_gsap|GreenSock/.test(body)) return 'gsap';
  return null;
}

/** Records motion chunk requests (URL + kind). */
function recordMotion(page: Page): { at: { kind: Kind; url: string }[]; done: Promise<void>[] } {
  const rec = { at: [] as { kind: Kind; url: string }[], done: [] as Promise<void>[] };
  page.on('request', (req) => {
    rec.done.push(
      req
        .response()
        .then(() => kindOf(req))
        .then((kind) => {
          if (kind) rec.at.push({ kind, url: req.url() });
        }),
    );
  });
  return rec;
}

test.describe('lazy loading', () => {
  test('desktop: nothing before the load event; GSAP and Lenis after idle', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'desktop Chromium');
    const rec = recordMotion(page);
    await open(page);
    await page.waitForFunction(() => document.documentElement.dataset['motion'] === 'ready');
    await Promise.all(rec.done);
    const kinds = new Set(rec.at.map((r) => r.kind));
    expect([...kinds].sort()).toEqual(['gsap', 'lenis']);
    // Browser timings: every motion chunk starts after the load event ended.
    const timing = await page.evaluate(
      (urls) => {
        const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        return {
          load: nav.loadEventEnd,
          starts: performance
            .getEntriesByType('resource')
            .filter((r) => urls.includes(r.name))
            .map((r) => r.startTime),
        };
      },
      rec.at.map((r) => r.url),
    );
    expect(timing.starts.length).toBe(rec.at.length);
    for (const t of timing.starts) expect(t).toBeGreaterThan(timing.load);
  });

  test('touch: GSAP after idle, Lenis never', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile-390', 'touch');
    const rec = recordMotion(page);
    await open(page);
    await page.waitForFunction(() => document.documentElement.dataset['motion'] === 'ready');
    await page.waitForTimeout(500);
    await Promise.all(rec.done);
    expect(new Set(rec.at.map((r) => r.kind))).toEqual(new Set(['gsap']));
    expect(await page.evaluate(() => document.documentElement.classList.contains('lenis'))).toBe(
      false,
    );
  });

  test.describe('reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('loads neither, hides nothing', async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop-1440', 'desktop Chromium');
      const rec = recordMotion(page);
      await open(page);
      await page.mouse.wheel(0, 4000);
      await page.waitForTimeout(2000);
      await Promise.all(rec.done);
      expect(rec.at).toEqual([]);
      const dim = await page.evaluate(() =>
        // Page content (HTML in main) that is laid out and not visibility-hidden.
        [...document.querySelectorAll<HTMLElement>('main *')]
          .filter((e) => e instanceof HTMLElement)
          .filter(
            (e) =>
              e.checkVisibility({ visibilityProperty: true }) &&
              parseFloat(getComputedStyle(e).opacity) < 1,
          )
          .map((e) => e.className),
      );
      expect(dim).toEqual([]);
    });
  });
});

test.describe('JS off', () => {
  // Reduced motion: the hero's CSS rise (tested on its own) is not what this checks, and headless
  // Chromium barely advances CSS animation time on a page without script.
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  test('every section heading and paragraph is visible', async ({ page, consoleProblems }) => {
    await page.goto('/');
    await page.waitForLoadState('load');
    const hidden = await page.evaluate(() => {
      const els = [...document.querySelectorAll<HTMLElement>('main section :is(h1, h2, h3, p)')];
      const shown = els.filter((e) => e.checkVisibility());
      return {
        count: shown.length,
        bad: shown
          .filter((e) => getComputedStyle(e).opacity !== '1' || e.getClientRects().length === 0)
          .map((e) => e.textContent?.slice(0, 30)),
      };
    });
    expect(hidden.count).toBeGreaterThan(6);
    expect(hidden.bad).toEqual([]);
    allowConsole(consoleProblems, /preloaded using link preload but not used/); // no script runs
  });
});

for (const theme of THEMES) {
  test.describe(`reveal · ${theme}`, () => {
    test.use({ theme });

    test('end state after scrolling: opacity 1, transform none', async ({ page }) => {
      await open(page);
      await revealAll(page);
      await page.waitForTimeout(1000);
      const states = await page.$$eval('[pfreveal], [pfrevealstagger] > *', (els) =>
        els
          .filter((e) => (e as HTMLElement).checkVisibility())
          .map((e) => {
            const cs = getComputedStyle(e);
            return `${cs.opacity} ${cs.transform}`;
          }),
      );
      expect(states.length).toBeGreaterThan(5);
      expect(new Set(states)).toEqual(new Set(['1 none']));
    });

    test('never hides content that is on screen (load at #about)', async ({ page }) => {
      await page.goto('/#about');
      await page.waitForFunction(() => document.documentElement.dataset['motion'] === 'ready');
      // Sample the visible About heading every frame for 1.5 s after the motion layer is ready.
      const min = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const h = [...document.querySelectorAll<HTMLElement>('#about h2')][0];
            let low = 1;
            const end = performance.now() + 1500;
            const tick = () => {
              if (h) low = Math.min(low, parseFloat(getComputedStyle(h).opacity));
              if (performance.now() < end) requestAnimationFrame(tick);
              else resolve(low);
            };
            tick();
          }),
      );
      expect(min).toBe(1);
      const inView = await page.evaluate(() => {
        const r = document.querySelector('#about h2')?.getBoundingClientRect();
        return !!r && r.top < innerHeight && r.bottom > 0;
      });
      expect(inView).toBe(true);
    });
  });
}

test('no layout shift while scrolling the whole page', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'layout-shift entries are Chromium-only');
  await open(page);
  await page.evaluate(() => {
    (window as unknown as { __cls: number }).__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      })[])
        if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await revealAll(page);
  const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
  expect(cls).toBeLessThan(0.05);
});

/** Wait for a scroll to come to rest (same position over 300 ms, after it has moved). */
async function scrollRest(page: Page): Promise<void> {
  let last = -1;
  await expect
    .poll(
      async () => {
        const y = await page.evaluate(() => scrollY);
        const still = y === last && y > 0;
        last = y;
        return still;
      },
      { intervals: [300], timeout: 8000 },
    )
    .toBe(true);
}

async function anchorLands(page: Page, heading: string): Promise<void> {
  await scrollRest(page);
  const m = await page.evaluate((sel) => {
    const pill = document.querySelector('header .hdr__pill, header')?.getBoundingClientRect();
    const h = [...document.querySelectorAll<HTMLElement>(sel)].find((e) => e.checkVisibility());
    return {
      pill: pill?.bottom ?? 0,
      top: h?.getBoundingClientRect().top ?? -1,
      focused: h === document.activeElement,
    };
  }, heading);
  expect(m.top).toBeGreaterThanOrEqual(m.pill + 8);
  expect(m.top).toBeLessThanOrEqual(160);
  expect(m.focused).toBe(true);
}

test.describe('anchor navigation', () => {
  test('nav "About" lands below the header pill and focuses the heading', async ({
    page,
  }, info) => {
    test.skip(isTouch(info.project.name) || info.project.name === 'tablet-768', 'desktop nav');
    await open(page);
    await page.locator('.hdr__nav').getByRole('link', { name: 'About' }).click();
    await anchorLands(page, '#about h2');
    expect(new URL(page.url()).hash).toBe('#about');
  });

  test('"I’m hiring" lands on the recruiters card and focuses it', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: /I’m hiring/ }).click();
    await anchorLands(page, '#recruiters h2, [data-anchor="recruiters"]');
  });
});

test('Lenis stops while the mobile menu is open (fine pointer at 700 px)', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'desktop Chromium');
  await page.setViewportSize({ width: 700, height: 900 });
  await open(page);
  await page.waitForFunction(() => document.documentElement.classList.contains('lenis'));
  const stopped = () =>
    page.evaluate(() => document.documentElement.classList.contains('lenis-stopped'));
  expect(await stopped()).toBe(false);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect.poll(stopped).toBe(true);
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect.poll(stopped).toBe(false);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
});
