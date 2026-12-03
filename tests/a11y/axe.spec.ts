import AxeBuilder from '@axe-core/playwright';
import {
  FIXTURES_URL,
  THEMES,
  expect,
  freeze,
  open,
  revealAll,
  settle,
  test,
} from '../helpers/fixtures';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });
    for (const path of [
      '/',
      '/work',
      '/work/project-name',
      '/privacy',
      '/404',
      `${FIXTURES_URL}/`,
      `${FIXTURES_URL}/notes`,
      `${FIXTURES_URL}/notes/fast-client-site`,
    ]) {
      test(`${path}: zero axe violations`, async ({ page }) => {
        await freeze(page, { clock: false });
        await open(page, path);
        await revealAll(page);
        await settle(page);
        const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        expect(
          r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
        ).toEqual([]);
      });
    }

    test('mobile menu open: zero axe violations', async ({ page }) => {
      await open(page);
      const burger = page.getByRole('button', { name: 'Open menu' });
      test.skip(!(await burger.isVisible()), 'hamburger only below 1024 px');
      await burger.click();
      await settle(page);
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(r.violations.map((v) => v.id)).toEqual([]);
    });

    test('⌘K menu open: zero axe violations', async ({ page }) => {
      await open(page);
      await page.locator('.hdr__search').click();
      await expect(page.locator('pf-command-menu dialog')).toBeVisible();
      await settle(page);
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });

    test('gallery lightbox open: zero axe violations', async ({ page }) => {
      await open(page, `${FIXTURES_URL}/work/project-name`);
      const first = page.locator('.gal__card').first();
      await first.scrollIntoViewIfNeeded();
      await expect(async () => {
        await first.click({ timeout: 1000 });
        await expect(page.locator('dialog.lb')).toBeVisible({ timeout: 500 });
      }).toPass({ timeout: 10_000 });
      await settle(page);
      const r = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      expect(
        r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    });

    test('every interactive element shows a visible focus ring', async ({ page, browserName }) => {
      test.skip(browserName === 'webkit', 'WebKit skips links on Tab by default');
      await open(page);
      const seen = new Set<string>();
      for (let i = 0; i < 25; i++) {
        await page.keyboard.press('Tab');
        const f = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const cs = getComputedStyle(el);
          return {
            id: el.outerHTML.slice(0, 60),
            outline: cs.outlineStyle,
            width: parseFloat(cs.outlineWidth),
          };
        });
        if (!f || seen.has(f.id)) continue;
        seen.add(f.id);
        expect(f.outline, f.id).not.toBe('none');
        expect(f.width, f.id).toBeGreaterThanOrEqual(2);
      }
      expect(seen.size).toBeGreaterThan(3);
    });
  });
}
