import {
  THEMES,
  allowConsole,
  expect,
  freeze,
  isMobileLayout,
  open,
  test,
} from '../helpers/fixtures';
import { SITE } from '../../src/content/site.config';

/**
 * Links whose target the owner still has to send (WEEK-2-PLAN Task 5, "Must fill before launch").
 * The crawler asserts each one is still missing, so the entry must be removed once the file ships.
 */
const KNOWN_PLACEHOLDER_LINKS = new Set([SITE.resumeUrl]);

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });

    test('header gains its scrolled state after 80 px', async ({ page }) => {
      await open(page);
      const hdr = page.locator('header.hdr');
      await expect(hdr).not.toHaveClass(/is-scrolled/);
      await page.evaluate(() => window.scrollTo(0, 79));
      await page.waitForTimeout(100);
      await expect(hdr).not.toHaveClass(/is-scrolled/);
      await page.evaluate(() => window.scrollTo(0, 80));
      await expect(hdr).toHaveClass(/is-scrolled/);
    });

    test('scroll-spy marks About when #about reaches 30 % of the viewport', async ({
      page,
    }, info) => {
      const vp = page.viewportSize();
      test.skip(!vp || isMobileLayout(vp.width), 'nav pill is desktop only');
      await open(page);
      await page.evaluate(() => {
        const el = document.getElementById('about');
        if (el)
          window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - innerHeight * 0.3);
      });
      const about = page.locator('.hdr__nav').getByRole('link', { name: 'About' });
      await expect(about).toHaveAttribute('aria-current', 'true');
      await expect(page.locator('.hdr__nav [aria-current]')).toHaveCount(1);
      info.annotations.push({
        type: 'note',
        description: 'Work in Week 2 replaces the empty anchors',
      });
    });

    test('mobile menu: opens, Esc closes, focus returns to the hamburger', async ({ page }) => {
      await open(page);
      const burger = page.getByRole('button', { name: 'Open menu' });
      test.skip(!(await burger.isVisible()), 'hamburger only below 1024 px');
      await burger.click();
      const dialog = page.getByRole('dialog', { name: 'Menu' });
      await expect(dialog).toBeVisible();
      await expect(burger).toHaveAttribute('aria-expanded', 'true');
      await expect(page.locator('html')).toHaveClass(/is-locked/);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(burger).toHaveAttribute('aria-expanded', 'false');
      await expect(burger).toBeFocused();
      await expect(page.locator('html')).not.toHaveClass(/is-locked/);
    });

    test('mobile menu: Tab ×20 never leaves the menu', async ({ page }) => {
      await open(page);
      const burger = page.getByRole('button', { name: 'Open menu' });
      test.skip(!(await burger.isVisible()), 'hamburger only below 1024 px');
      await burger.click();
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press(i % 7 === 6 ? 'Shift+Tab' : 'Tab');
        expect(await page.evaluate(() => !!document.activeElement?.closest('#mobile-menu'))).toBe(
          true,
        );
      }
    });

    test('mobile menu: close button and link tap close it', async ({ page }) => {
      await open(page);
      const burger = page.getByRole('button', { name: 'Open menu' });
      test.skip(!(await burger.isVisible()), 'hamburger only below 1024 px');
      await burger.click();
      await page.getByRole('button', { name: 'Close menu' }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(burger).toBeFocused();
      await burger.click();
      await page.getByRole('dialog').getByRole('link', { name: 'Work' }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(page).toHaveURL(/#work$/);
    });

    test('footer shows the current year (clock 2026-12-01)', async ({ page }) => {
      await freeze(page);
      await open(page);
      await expect(page.locator('footer')).toContainText('© 2026');
    });

    test('skip link is the first tab stop and moves focus to main', async ({
      page,
      browserName,
    }) => {
      test.skip(browserName === 'webkit', 'WebKit skips links on Tab unless the OS setting is on');
      await open(page);
      await page.keyboard.press('Tab');
      const skip = page.getByRole('link', { name: 'Skip to content' });
      await expect(skip).toBeFocused();
      expect(await skip.evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
      await page.keyboard.press('Enter');
      await expect(page.locator('#main')).toBeFocused();
    });

    test('back to top scrolls up and focuses main', async ({ page }) => {
      await open(page);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page
        .locator('footer')
        .getByRole('link', { name: /Back to top/ })
        .filter({ visible: true })
        .click();
      await page.waitForFunction(() => window.scrollY === 0);
      await expect(page.locator('#main')).toBeFocused();
    });

    // Week 4 (FR-39): the Search button now opens the ⌘K menu (tests/e2e/command-menu.spec.ts).
    test('⌘K button is visible and opens the command menu', async ({ page }) => {
      await open(page);
      const search = page.getByRole('button', { name: /Search/ });
      await expect(search).toBeVisible();
      await search.click();
      await expect(page.locator('pf-command-menu dialog')).toBeVisible();
    });
  });
}

test('every internal link resolves (pages and in-page anchors)', async ({
  page,
  request,
}, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'crawl once');
  const seen = new Set<string>();
  const queue = ['/'];
  while (queue.length) {
    const path = queue.shift() as string;
    if (seen.has(path)) continue;
    seen.add(path);
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    await page.goto(path);
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href') ?? ''));
    for (const href of hrefs) {
      if (/^(https?:|mailto:)/.test(href)) continue;
      if (KNOWN_PLACEHOLDER_LINKS.has(href)) {
        expect((await request.get(href)).status(), `${href} shipped: drop the placeholder`).toBe(
          404,
        );
        continue;
      }
      const url = new URL(href, `http://x${path}`);
      if (url.hash) {
        const target = url.pathname === path ? page : null;
        if (target)
          expect(await page.locator(url.hash).count(), `${path} → ${href}`).toBeGreaterThan(0);
        else queue.push(url.pathname);
      }
      if (!seen.has(url.pathname)) queue.push(url.pathname);
    }
  }
  expect([...seen].sort()).toEqual([
    '/',
    '/privacy',
    '/work',
    '/work/project-2',
    '/work/project-3',
    '/work/project-4',
    '/work/project-5',
    '/work/project-6',
    '/work/project-name',
  ]);
});

test('unknown paths get the 404 page', async ({ request, page, consoleProblems }) => {
  const res = await request.get('/no-such-page');
  expect(res.status()).toBe(404);
  await page.goto('/no-such-page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('404');
  allowConsole(consoleProblems, /status of 404/); // the document itself is the 404 response
});

// WEEK-4-PLAN Task 0.5: the Utility board draws no ambient glow.
for (const path of ['/privacy', '/404', '/does-not-exist']) {
  test(`${path}: no ambient glow`, async ({ page, consoleProblems }) => {
    await page.goto(path);
    await expect(page.locator('.glow')).toBeHidden();
    allowConsole(consoleProblems, /status of 404/); // unknown URL: the document is the 404 response
  });
}
test('/: the ambient glow shows', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.glow')).toBeVisible();
});
