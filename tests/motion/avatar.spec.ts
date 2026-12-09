import type { Page } from '@playwright/test';
import { MOUTH } from '../../src/app/avatar/avatar.config';
import { expect, open, test } from '../helpers/fixtures';

// WEEK-4-PLAN Task 5 (FR-8, FR-36, FR-43): avatar behaviours on the hero (dark theme draws the eyes).

const eyes = (page: Page) => page.locator('.hero pf-avatar .av--dark .eyes');
const pupilX = (page: Page) =>
  eyes(page).evaluate((g) => parseFloat(getComputedStyle(g).translate) || 0);

async function heroAvatar(page: Page): Promise<{ x: number; y: number }> {
  await open(page);
  await expect(page.locator('.hero pf-avatar')).toHaveAttribute('data-eyes', /live|idle/);
  const b = await page.locator('.hero__card').boundingBox();
  return { x: (b?.x ?? 0) + (b?.width ?? 0) / 2, y: (b?.y ?? 0) + (b?.height ?? 0) / 2 };
}

test.describe('desktop, fine pointer', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'desktop Chromium');
  });

  test('eyes follow the pointer, clamped to ±3', async ({ page }) => {
    const c = await heroAvatar(page);
    await page.mouse.move(1430, c.y);
    await expect.poll(() => pupilX(page)).toBe(3);
    await page.mouse.move(5, c.y);
    await expect.poll(() => pupilX(page)).toBe(-3);
  });

  test('no eye loop while the avatar is off-screen', async ({ page }) => {
    const c = await heroAvatar(page);
    await page.mouse.move(1430, c.y);
    await expect.poll(() => pupilX(page)).toBe(3);
    await page.evaluate(() => window.scrollTo(0, innerHeight * 3));
    await expect(page.locator('.hero pf-avatar')).toHaveAttribute('data-eyes', 'idle');
    for (const x of [5, 300, 900]) await page.mouse.move(x, 400);
    await page.waitForTimeout(300);
    await expect(page.locator('.hero pf-avatar')).toHaveAttribute('data-eyes', 'idle');
    expect(await pupilX(page)).toBe(3);
  });

  test('smiles on "Hire me" hover and focus, within 300 ms', async ({ page }) => {
    await heroAvatar(page);
    const smile = page.locator('.hero pf-avatar .av--dark .mouth--smile');
    expect(await smile.getAttribute('d')).toBe(MOUTH.dark.smile);
    const opacity = () => smile.evaluate((m) => getComputedStyle(m).opacity);
    const cta = page.locator('.hero__cta.btn-p');
    await cta.hover();
    await page.waitForTimeout(300);
    expect(await opacity()).toBe('1');
    await page.mouse.move(5, 5);
    await expect.poll(opacity).toBe('0');
    await cta.focus();
    await page.waitForTimeout(300);
    expect(await opacity()).toBe('1');
  });

  test('one wave starts after the hero rise (≥ 800 ms), then the idle loop', async ({ page }) => {
    await open(page);
    const waves = await page.locator('.hero pf-avatar .av--dark .wave').evaluate((g) =>
      g.getAnimations().map((a) => ({
        // Angular scopes keyframe names with the component's attribute.
        name: (a as CSSAnimation).animationName.replace(/^_ngcontent-[^_]+_/, ''),
        delay: Number(a.effect?.getTiming().delay ?? 0),
        iterations: a.effect?.getTiming().iterations,
      })),
    );
    expect(waves).toEqual([
      { name: 'wave-hello', delay: 1120, iterations: 1 },
      { name: 'wave', delay: 2320, iterations: Infinity },
    ]);
  });

  test('theme swap crossfades to the sunglasses within 250 ms', async ({ page }) => {
    await open(page);
    const op = (v: string) =>
      page.locator(`.hero pf-avatar .av--${v}`).evaluate((s) => getComputedStyle(s).opacity);
    expect([await op('dark'), await op('light')]).toEqual(['1', '0']);
    // Timed from the crossfade's own start: the View Transition holds rendering for a frame or
    // two after data-theme flips, so CSS transitions begin a little later than the click.
    const swap = async (to: string) => {
      const started = page
        .locator('.hero pf-avatar .av--light')
        .evaluate(
          (el) =>
            new Promise<void>((r) =>
              el.addEventListener(
                'transitionstart',
                (e) => (e as TransitionEvent).propertyName === 'opacity' && r(),
              ),
            ),
        );
      await page.locator('.hdr__theme').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', to);
      await started;
      await page.waitForTimeout(250);
    };
    await swap('light');
    expect([await op('dark'), await op('light')]).toEqual(['0', '1']);
    await swap('dark');
    expect([await op('dark'), await op('light')]).toEqual(['1', '0']);
  });
});

test('reduced motion: no running avatar animations, no eye loop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.waitForTimeout(500);
  const running = await page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (a) =>
            (a.effect as KeyframeEffect | null)?.target?.closest('pf-avatar') &&
            a.playState === 'running',
        ).length,
  );
  expect(running).toBe(0);
  await expect(page.locator('.hero pf-avatar')).not.toHaveAttribute('data-eyes', /.*/);
});
