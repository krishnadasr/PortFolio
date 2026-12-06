import { THEMES, expect, freeze, settle, test } from '../helpers/fixtures';

const SECTION_PROJECTS = ['mobile-390', 'desktop-1440'];
const FULL_PAGE_PROJECTS = [
  'mobile-360',
  'mobile-390',
  'tablet-768',
  'desktop-1280',
  'desktop-1440',
  'desktop-1920',
];

for (const theme of THEMES) {
  test.describe(`visual · ${theme}`, () => {
    test.use({ theme });

    test.beforeEach(async ({ page }) => {
      await freeze(page);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator('.proof')).toHaveClass(/is-ready/);
      await settle(page);
    });

    test('header, hero and footer', async ({ page }, info) => {
      test.skip(!SECTION_PROJECTS.includes(info.project.name), 'sections at 390 and 1440');
      await expect(page.locator('header.hdr')).toHaveScreenshot(`header-${theme}.png`);
      await expect(page.locator('section.hero')).toHaveScreenshot(`hero-${theme}.png`);
      await expect(page.locator('footer.ftr')).toHaveScreenshot(`footer-${theme}.png`);
    });

    test('intro sections (marquee, About, How I work, Recruiters, Services)', async ({
      page,
    }, info) => {
      test.skip(!SECTION_PROJECTS.includes(info.project.name), 'sections at 390 and 1440');
      const desktop = info.project.name === 'desktop-1440';
      if (desktop)
        await expect(page.locator('pf-marquee')).toHaveScreenshot(`marquee-${theme}.png`);
      await expect(page.locator('#about')).toHaveScreenshot(`about-${theme}.png`);
      if (desktop) {
        await expect(page.locator('#how-i-work')).toHaveScreenshot(`how-i-work-${theme}.png`);
        await expect(page.locator('#recruiters')).toHaveScreenshot(`recruiters-${theme}.png`);
      }
      await expect(page.locator('#services')).toHaveScreenshot(`services-${theme}.png`);
    });

    test('Selected work (List view on desktop, cards on mobile; Grid view)', async ({
      page,
    }, info) => {
      test.skip(!SECTION_PROJECTS.includes(info.project.name), 'sections at 390 and 1440');
      await expect(page.locator('#work')).toHaveScreenshot(`work-${theme}.png`);
      if (info.project.name !== 'desktop-1440') return;
      await page.getByRole('button', { name: 'Grid' }).click();
      await expect(page.locator('#work .work__list')).toBeHidden();
      await page.mouse.move(0, 0); // resting Grid, not the card the click left under the pointer
      await expect(page.locator('#work')).toHaveScreenshot(`work-grid-${theme}.png`);
    });

    test('mobile menu open', async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile-390', 'menu at 390');
      await page.getByRole('button', { name: 'Open menu' }).click();
      await settle(page);
      await expect(page).toHaveScreenshot(`menu-${theme}.png`);
    });

    test('full page', async ({ page }, info) => {
      test.skip(!FULL_PAGE_PROJECTS.includes(info.project.name), 'full page at the test widths');
      // Contact hydrates on viewport; capture its frozen clock (§9.4), not the empty prerendered slot.
      await page.locator('#contact').scrollIntoViewIfNeeded();
      await expect(page.locator('.ct__clock')).toHaveText('11:28 PM');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForFunction(() => scrollY === 0);
      await settle(page);
      await expect(page).toHaveScreenshot(`page-${theme}.png`, { fullPage: true });
    });
  });
}
