import { readFileSync } from 'node:fs';
import { allowConsole, expect, open, test } from '../helpers/fixtures';

// Week 5+ per-task smoke run (npm run check:fast, CLAUDE.md §9.0): desktop-1440 + mobile-390, dark
// theme. Every prerendered route (sitemap) plus the 404 page loads with no console errors or
// warnings (the fixture asserts that), no horizontal overflow and its key landmarks.
const sitemap = readFileSync('dist/portfolio/browser/sitemap.xml', 'utf8');
const routes = [...sitemap.matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map(
  (m) => m[1] ?? '/',
);

for (const route of [...routes, '/this-page-does-not-exist']) {
  test(`smoke ${route}`, async ({ page, consoleProblems }) => {
    await open(page, route);
    if (!routes.includes(route)) allowConsole(consoleProblems, /status of 404/); // the 404 document itself
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    for (const sel of ['a.skip-link[href="#main"]', 'header', 'main#main', 'h1'])
      await expect(page.locator(sel).first(), sel).toBeAttached();
    await expect(page.locator('h1')).toHaveCount(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'no horizontal overflow',
    ).toBe(true);
    // Scroll to the end so deferred sections load and get the same checks.
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForLoadState('networkidle');
    await expect(page.locator('footer').first(), 'footer').toBeAttached();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'no horizontal overflow after scrolling',
    ).toBe(true);
  });
}

test('smoke: routes found in sitemap.xml', () => {
  expect(routes.length).toBeGreaterThan(3);
  expect(routes).toContain('/');
});
