import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { FIXTURES_URL, THEMES, expect, isTouch, open, test } from '../helpers/fixtures';

// WEEK-3-PLAN Task 4 (FR-29–33, FR-42): project page.

const DIST = 'dist/portfolio/browser';
const SLUGS = ['project-name', 'project-2', 'project-3', 'project-4', 'project-5', 'project-6'];
const fx = (slug: string) => `${FIXTURES_URL}/work/${slug}`;
const videoRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (r) => /\.(webm|mp4|vtt)/.test(r.url()) && urls.push(r.url()));
  return urls;
};

test('every prerendered project page: one h1, title, description, canonical, CreativeWork', async ({}, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'file check once');
  for (const slug of SLUGS) {
    const html = readFileSync(join(DIST, 'work', slug, 'index.html'), 'utf8');
    expect(html.match(/<h1[\s>]/g), slug).toHaveLength(1);
    expect(html).toMatch(/<title>\[Project[^<]*\] — \[Your Name\]<\/title>/);
    expect(html).toContain(`<link rel="canonical" href="https://`);
    expect(html).toContain(`/work/${slug}"`);
    const ld = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/g),
    ].map((m) => JSON.parse(m[1] ?? '{}') as Record<string, unknown>);
    const work = ld.find((d) => d['@type'] === 'CreativeWork');
    expect(work, slug).toBeTruthy();
    expect(work?.['name']).toMatch(/^\[Project/);
    expect(work?.['url']).toMatch(new RegExp(`/work/${slug}$`));
    expect((work?.['creator'] as Record<string, unknown>)['@type']).toBe('Person');
  }
});

for (const theme of THEMES) {
  test.describe(`project page · ${theme}`, () => {
    test.use({ theme });

    test('intro: back link, meta, h1, facts, CTAs (noopener), measured badges only', async ({
      page,
    }) => {
      await open(page, fx('project-name'));
      await expect(page.getByRole('link', { name: '← ALL WORK' })).toHaveAttribute('href', '/work');
      await expect(page.locator('.pp__meta')).toHaveText('WEB APP · 2026 · Personal');
      await expect(page.locator('h1')).toHaveText('[Project name]');
      await expect(page.locator('.pp__key')).toHaveText(['ROLE', 'TIMELINE', 'TYPE', 'STACK']);
      for (const name of ['Visit live site ↗', 'Code ↗'])
        await expect(page.getByRole('link', { name })).toHaveAttribute('rel', /noopener/);
      await expect(page.locator('.pp__badge')).toHaveText([
        'LIGHTHOUSE 100',
        'LCP 0.9s',
        'CLS 0.01',
        'A11Y 100',
      ]);
      await expect(page.locator('footer.ftr')).toHaveClass(/ftr--slim/);
      await expect(
        page.locator('footer').getByRole('link', { name: 'Back to top ↑' }),
      ).toBeVisible();
    });

    test('no source link: "Code ↗" absent; no LCP: no LCP badge', async ({ page }) => {
      await open(page, fx('project-4'));
      await expect(page.getByRole('link', { name: 'Code ↗' })).toHaveCount(0);
      await expect(page.getByRole('link', { name: 'Visit live site ↗' })).toBeVisible();
      await open(page, fx('project-2'));
      await expect(page.locator('.pp__badge', { hasText: 'LCP' })).toHaveCount(0);
      await expect(page.locator('.pp__badge').first()).toHaveText('LIGHTHOUSE 99');
    });

    test('results: 3 numbers, first in --acc; hidden without results', async ({ page }) => {
      await open(page, fx('project-name'));
      const nums = page.locator('.pp__num');
      await expect(nums).toHaveCount(3);
      const [acc, plain] = await nums.evaluateAll((els) =>
        els.slice(0, 2).map((e) => getComputedStyle(e).color),
      );
      expect(acc).not.toBe(plain);
      await open(page, fx('project-2'));
      await expect(page.locator('#pp-results')).toHaveCount(0);
      // No gap: the story follows the walkthrough directly.
      expect(
        await page.evaluate(
          () => document.getElementById('pp-walkthrough')?.nextElementSibling?.id,
        ),
      ).toBe('pp-story');
    });

    test('prev/next wrap around: project 1 → prev 6, next 2', async ({ page }) => {
      await open(page, fx('project-name'));
      const nav = page.locator('#pp-nav');
      await nav.scrollIntoViewIfNeeded();
      await expect(nav.getByRole('link').first()).toHaveAttribute('href', '/work/project-6');
      await expect(nav.getByRole('link').last()).toHaveAttribute('href', '/work/project-2');
      await expect(nav.getByRole('link').last()).toContainText('[Project 2]');
    });

    test('story from Markdown, features, stack chips, CTA band', async ({ page }) => {
      await open(page, fx('project-name'));
      await expect(page.locator('.pp__label')).toHaveText([
        '01 — THE PROBLEM',
        '02 — WHAT I BUILT',
        '03 — MY ROLE',
      ]);
      await expect(page.locator('h2.pp__h2').first()).toHaveText('[What was broken or missing]');
      await expect(page.locator('.pp__list li')).toHaveCount(3);
      await expect(page.locator('.pp__chip')).toHaveText([
        'Angular 22',
        'SCSS',
        'Node.js',
        'Firebase',
        'Cloudflare',
      ]);
      await expect(page.locator('.cta').getByRole('link')).toHaveAttribute('href', '/#contact');
    });
  });
}

test.describe('walkthrough', () => {
  test('nothing loads until play; play swaps in a focused <video controls>, no shift', async ({
    page,
  }) => {
    const videos = videoRequests(page);
    await open(page, fx('project-name'));
    await page.waitForTimeout(500);
    expect(videos).toEqual([]);
    const frame = page.locator('.wt__screen');
    // Document coordinates: the click may scroll the page.
    const box = () =>
      frame.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const px = (v: number) => Math.round(v * 10) / 10;
        return { x: px(r.x), y: px(r.y + scrollY), w: px(r.width), h: px(r.height) };
      });
    const before = await box();
    await page.evaluate(() => {
      (window as unknown as { shifts: number }).shifts = 0;
      // Page elements only: Chromium's native controls panel (UA shadow DOM, no node exposed)
      // reports a shift when it auto-hides 1 s into playback (DECISIONS week-3).
      interface Shift {
        value: number;
        sources: { node: Node | null }[];
      }
      if (!PerformanceObserver.supportedEntryTypes.includes('layout-shift')) return; // Firefox, WebKit
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as unknown as Shift[])
          if (e.sources.some((s) => s.node))
            (window as unknown as { shifts: number }).shifts += e.value;
      }).observe({ type: 'layout-shift' });
    });
    const play = page.getByRole('button', { name: 'Play walkthrough video' });
    const video = page.locator('video[controls]');
    // Retry only until hydration takes the click; the video then reveals on loadedmetadata.
    await expect(async () => {
      if (await play.isVisible()) await play.click({ timeout: 1000 });
      await expect(video).toBeAttached({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await expect(video).toBeVisible();
    await expect(video).toBeFocused();
    await expect(video.locator('track[kind="captions"]')).toHaveAttribute('default', '');
    expect(await box()).toEqual(before);
    expect(await page.evaluate(() => (window as unknown as { shifts: number }).shifts)).toBe(0);
    // Loads after play (WebKit does not report media requests to Playwright: readyState instead).
    await expect
      .poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState))
      .toBeGreaterThan(0);
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as unknown as { shifts: number }).shifts)).toBe(0);
  });

  test('no walkthrough: mock frame, no play button, no pill', async ({ page }) => {
    await open(page, fx('project-2'));
    await expect(page.locator('.wt')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play walkthrough video' })).toHaveCount(0);
    await expect(page.locator('.wt__pill')).toHaveCount(0);
  });
});

test.describe('gallery lightbox', () => {
  const dialog = (page: Page) => page.locator('dialog.lb');
  const caption = (page: Page) => dialog(page).locator('.lb__cap');

  async function openFirst(page: Page) {
    await open(page, fx('project-name'));
    const first = page.locator('.gal__card').first();
    await first.scrollIntoViewIfNeeded();
    await expect(async () => {
      await first.click({ timeout: 1000 });
      await expect(dialog(page)).toBeVisible({ timeout: 500 });
    }).toPass({ timeout: 10_000 });
    return first;
  }

  test('click → → → Esc: 1, 2, 3, 1, closed; focus back on the thumbnail; page locked', async ({
    page,
  }) => {
    const first = await openFirst(page);
    await expect(caption(page)).toContainText('1 of 3');
    await expect(page.locator('html')).toHaveClass(/is-locked/);
    await expect(dialog(page).locator('img')).toHaveAttribute('alt', /\S/);
    for (const n of [2, 3, 1]) {
      await page.keyboard.press('ArrowRight');
      await expect(caption(page)).toContainText(`${n} of 3`);
    }
    await page.keyboard.press('ArrowLeft');
    await expect(caption(page)).toContainText('3 of 3');
    await dialog(page).getByRole('button', { name: 'Next screenshot' }).click();
    await expect(caption(page)).toContainText('1 of 3');
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(first).toBeFocused();
    await expect(page.locator('html')).not.toHaveClass(/is-locked/);
  });

  test('Tab ×10 keeps focus inside', async ({ page }, info) => {
    test.skip(isTouch(info.project.name), 'keyboard');
    await openFirst(page);
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog.lb'))).toBe(true);
    }
    await dialog(page).getByRole('button', { name: 'Close' }).click();
    await expect(dialog(page)).toBeHidden();
  });

  test('swipe left/right turns the page (touch)', async ({ page }, info) => {
    // Synthetic Touch objects need Chromium (WebKit has no Touch constructor).
    test.skip(info.project.name !== 'mobile-360', 'Chromium touch project');
    await openFirst(page);
    const swipe = (from: number, to: number) =>
      dialog(page).evaluate(
        (el, [a, b]) => {
          const t = (x: number) =>
            new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 });
          el.dispatchEvent(new TouchEvent('touchstart', { touches: [t(a)], bubbles: true }));
          el.dispatchEvent(new TouchEvent('touchend', { changedTouches: [t(b)], bubbles: true }));
        },
        [from, to] as const,
      );
    await swipe(300, 100);
    await expect(caption(page)).toContainText('2 of 3');
    await swipe(100, 300);
    await expect(caption(page)).toContainText('1 of 3');
  });

  test('placeholder project: the board caption cards, not buttons', async ({ page }) => {
    await open(page, '/work/project-name');
    const cards = page.locator('.gal__card');
    await expect(cards).toHaveText([
      'DESKTOP SCREENSHOT · CLICK TO ENLARGE',
      'MOBILE VIEW',
      'DETAIL',
    ]);
    await expect(page.locator('.gal button')).toHaveCount(0);
    await expect(page.locator('dialog.lb')).toHaveCount(0);
  });
});
