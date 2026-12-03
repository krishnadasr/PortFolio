import { SITE } from '../../src/content/site.config';
import { allowConsole, expect, open, test } from '../helpers/fixtures';

// WEEK-4-PLAN Task 4: Privacy (FR-22) and 404 (FR-23) from the Utility board.

test('unknown URL: the 404 page, one h1, noindex, the confused avatar', async ({
  page,
  consoleProblems,
}) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveText('404');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.locator('pf-avatar')).toHaveAttribute('data-state', 'confused');
  await expect(page.locator('pf-avatar .brows').filter({ visible: true })).toHaveCount(1);
  await expect(page.locator('pf-avatar .wave')).toBeHidden();
  await expect(page.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  allowConsole(consoleProblems, /status of 404/); // the 404 document is a 404 response
});

test('404 under reduced motion: the avatar is static', async ({ page, consoleProblems }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/404');
  await page.evaluate(() => document.fonts.ready);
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
  allowConsole(consoleProblems, /status of 404/);
});

test('privacy: names the configured services, board hierarchy, ≤ 680 px column', async ({
  page,
}) => {
  await open(page, '/privacy');
  const main = page.locator('article.page');
  await expect(main).toContainText(SITE.services.form);
  await expect(main).toContainText(SITE.services.analytics);
  await expect(main).toContainText(SITE.email);
  const order = await main.evaluate((el) =>
    [...el.children].map((c) => ({
      tag: c.tagName.toLowerCase(),
      size: parseFloat(getComputedStyle(c).fontSize),
    })),
  );
  expect(order.map((o) => o.tag)).toEqual(['span', 'h1', 'h2', 'p', 'h2', 'p', 'h2', 'p']);
  const size = (tag: string) => order.find((o) => o.tag === tag)?.size ?? 0;
  expect(size('h1')).toBeGreaterThan(size('h2'));
  expect(size('h2')).toBeGreaterThan(size('p'));
  const width = await main
    .locator('p')
    .first()
    .evaluate((p) => p.getBoundingClientRect().width);
  expect(width).toBeLessThanOrEqual(680);
});
