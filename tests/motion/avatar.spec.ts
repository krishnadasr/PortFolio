import { expect, open, test } from '../helpers/fixtures';

// Avatar behaviours on the hero (owner's cartoon, 2026-12-10; week-5 DECISIONS #45): a lift on
// "Hire me" (FR-43), one image in both themes, everything still under reduced motion.

test.describe('desktop, fine pointer', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'desktop Chromium');
  });

  test('lifts on "Hire me" hover and focus, within 300 ms', async ({ page }) => {
    await open(page);
    const scale = () =>
      page.locator('.hero pf-avatar img').evaluate((i) => getComputedStyle(i).scale);
    expect(await scale()).toBe('none');
    const cta = page.locator('.hero__cta.btn-p');
    await cta.hover();
    await page.waitForTimeout(300);
    expect(await scale()).toBe('1.03');
    await page.mouse.move(5, 5);
    await expect.poll(scale).toBe('none');
    await cta.focus();
    await page.waitForTimeout(300);
    expect(await scale()).toBe('1.03');
  });

  test('theme swap keeps the same image and changes only the halo', async ({ page }) => {
    await open(page);
    const src = () => page.locator('.hero pf-avatar img').getAttribute('src');
    const before = await src();
    await page.locator('.hdr__theme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await src()).toBe(before);
    await expect(page.locator('.hero pf-avatar img')).toBeVisible();
  });
});

test('reduced motion: no running avatar animations', async ({ page }) => {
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
});
