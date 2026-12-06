import { THEMES, allowConsole, expect, freeze, settle, test } from '../helpers/fixtures';

// WEEK-4-PLAN Task 4: Privacy (FR-22) and 404 (FR-23) at 390 and 1440, both themes.

for (const theme of THEMES) {
  test.describe(`visual · ${theme}`, () => {
    test.use({ theme });
    for (const [name, path] of [
      ['privacy', '/privacy'],
      ['not-found', '/no-such-page'],
    ] as const) {
      test(`${name} full page`, async ({ page, consoleProblems }, info) => {
        test.skip(!['mobile-390', 'desktop-1440'].includes(info.project.name), '390 and 1440');
        await freeze(page);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await settle(page);
        await expect(page).toHaveScreenshot(`${name}-${theme}.png`, { fullPage: true });
        allowConsole(consoleProblems, /status of 404/); // the 404 document is a 404 response
      });
    }
  });
}
