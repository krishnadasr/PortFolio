import type { Page } from '@playwright/test';
import { THEMES, expect, open, test } from '../helpers/fixtures';

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });

    test('hero rise ends at rest within 1.2 s (opacity 1, transform none)', async ({ page }) => {
      await page.goto('/');
      const timing = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => (a as CSSAnimation).animationName?.includes('rise'))
          .map((a) => {
            const t = a.effect?.getComputedTiming();
            return Number(t?.endTime ?? 0);
          }),
      );
      expect(timing.length).toBeGreaterThanOrEqual(6);
      expect(Math.max(...timing)).toBeLessThanOrEqual(1200);
      await page.waitForTimeout(1500);
      const states = await page.$$eval('.hero .rise', (els) =>
        els.map((e) => {
          const cs = getComputedStyle(e);
          return { o: cs.opacity, t: cs.transform };
        }),
      );
      for (const s of states) expect(s).toEqual({ o: '1', t: 'none' });
    });

    test('ambient loops only animate transform / opacity / box-shadow pulse', async ({ page }) => {
      await page.goto('/');
      const props = await page.evaluate(() =>
        document.getAnimations().flatMap((a) =>
          ((a.effect as KeyframeEffect | null)?.getKeyframes() ?? []).flatMap((k) =>
            Object.keys(k)
              .filter((p) => !['offset', 'easing', 'composite', 'computedOffset'].includes(p))
              .map((p) => ({
                p,
                name: (a as CSSAnimation).animationName,
                scroll: !(a.timeline instanceof DocumentTimeline),
              })),
          ),
        ),
      );
      // pulse is the board's live-dot keyframe (box-shadow); everything else is transform/opacity.
      // One exception (DECISIONS week-2 #15, week-3 #1): How I work switches its step colours and
      // name weight with scroll-driven, step-timed custom properties (no fade), only in `hiw-state`.
      const HIW = ['--hiw-n', '--hiw-name', '--hiw-text', '--hiw-w'];
      for (const { p, name, scroll } of props) {
        // Angular scopes component keyframe names (`_ngcontent-…_hiw-state`).
        if (HIW.includes(p) && /(^|_)hiw-state$/.test(name ?? '') && scroll) continue;
        expect(['transform', 'opacity', 'boxShadow']).toContain(p);
      }
    });
  });
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const theme of THEMES) {
    test(`${theme}: no running animations, everything at rest`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await open(page);
      const running = await page.evaluate(() =>
        document
          .getAnimations()
          .filter((a) => a.playState === 'running')
          .map((a) => (a as CSSAnimation).animationName),
      );
      expect(running).toEqual([]);
      const opacities = await page.$$eval('.hero .rise', (els) =>
        els.map((e) => getComputedStyle(e).opacity),
      );
      expect(new Set(opacities)).toEqual(new Set(['1']));
    });
  }

  test('magnetic CTA stays still', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'desktop pointer');
    await open(page);
    const cta = page.locator('.hero__cta').first();
    const b = await cta.boundingBox();
    if (!b) throw new Error('no CTA');
    await page.mouse.move(b.x + b.width / 2 + 60, b.y + 10);
    await page.waitForTimeout(400);
    expect(await cta.evaluate((el) => el.style.translate)).toBe('');
  });
});

// Rule 4: every ambient loop whose element is off-screen is paused (hero, marquee, contact dot).
const offscreenLoops = (page: Page) =>
  page.evaluate(() =>
    document
      .getAnimations()
      .filter((a) => a.effect?.getComputedTiming().iterations === Infinity)
      .flatMap((a) => {
        const el = (a.effect as KeyframeEffect | null)?.target;
        if (!el) return [];
        // Loops pause per section (pauseOffscreen on the section's host).
        const r = (el.closest('section') ?? el).getBoundingClientRect();
        const off = r.bottom < 0 || r.top > innerHeight;
        return off ? [`${el.getAttribute('class') ?? el.tagName}: ${a.playState}`] : [];
      }),
  );

test('ambient loops pause while the hero is off-screen', async ({ page }) => {
  await open(page);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.locator('pf-hero')).toHaveClass(/is-offscreen/);
  await expect
    .poll(async () => (await offscreenLoops(page)).filter((s) => !s.endsWith('paused')))
    .toEqual([]);
  expect((await offscreenLoops(page)).length).toBeGreaterThan(0);
});

test('the contact live dot pauses while Contact is off-screen', async ({ page }) => {
  await open(page);
  await page.locator('#contact').scrollIntoViewIfNeeded();
  // Hydrated (the clock fills in afterNextRender), so pauseOffscreen is watching.
  await expect(page.locator('.ct__clock')).not.toBeEmpty();
  await expect(page.locator('pf-contact')).not.toHaveClass(/is-offscreen/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.locator('pf-contact')).toHaveClass(/is-offscreen/);
  await expect
    .poll(async () => (await offscreenLoops(page)).filter((s) => !s.endsWith('paused')))
    .toEqual([]);
});
