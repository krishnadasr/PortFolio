import type { Page } from '@playwright/test';
import { FIXTURES_URL, THEMES, expect, freeze, settle, test } from '../helpers/fixtures';

// WEEK-3-PLAN Tasks 3–4: /work and the project page (placeholder content; the lightbox on fixtures).

const FULL_PAGE_PROJECTS = [
  'mobile-360',
  'mobile-390',
  'tablet-768',
  'desktop-1280',
  'desktop-1440',
  'desktop-1920',
];

async function ready(page: Page, url: string): Promise<void> {
  await freeze(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await settle(page);
}

for (const theme of THEMES) {
  test.describe(`visual · ${theme}`, () => {
    test.use({ theme });

    test('/work full page', async ({ page }, info) => {
      test.skip(!FULL_PAGE_PROJECTS.includes(info.project.name), 'full page at the test widths');
      await ready(page, '/work');
      await expect(page).toHaveScreenshot(`work-page-${theme}.png`, { fullPage: true });
    });

    test('project page full page', async ({ page }, info) => {
      test.skip(!FULL_PAGE_PROJECTS.includes(info.project.name), 'full page at the test widths');
      await ready(page, '/work/project-name');
      await expect(page).toHaveScreenshot(`project-page-${theme}.png`, { fullPage: true });
    });

    test('lightbox open (fixture screenshots)', async ({ page }, info) => {
      test.skip(!['mobile-390', 'desktop-1440'].includes(info.project.name), '390 and 1440');
      await ready(page, `${FIXTURES_URL}/work/project-name`);
      const first = page.locator('.gal__card').first();
      await first.scrollIntoViewIfNeeded();
      await expect(async () => {
        await first.click({ timeout: 1000 });
        await expect(page.locator('dialog.lb')).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 10_000 });
      await expect(page.locator('dialog.lb img')).toHaveJSProperty('complete', true);
      await expect(page).toHaveScreenshot(`lightbox-${theme}.png`);
    });
  });
}
