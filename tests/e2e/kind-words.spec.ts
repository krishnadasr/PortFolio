import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {
  FIXTURES_URL,
  THEMES,
  expect,
  isMobileLayout,
  isTouch,
  revealAll,
  settle,
  test,
} from '../helpers/fixtures';
import { layoutViolations } from '../helpers/layout-guards';

// WEEK-2-PLAN Task 7 (FR-48): built, absent until real testimonials exist.

test('production build: Kind words is absent from the prerendered home page', async ({}, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'file check once');
  const html = readFileSync('dist/portfolio/browser/index.html', 'utf8');
  expect(html).not.toContain('04 — KIND WORDS');
  expect(html).not.toContain('kind-words');
});

for (const theme of THEMES) {
  test.describe(`fixtures build · ${theme}`, () => {
    test.use({ theme });

    test('renders 2 quotes on desktop, 1 on mobile, logos on desktop', async ({ page }) => {
      await page.goto(`${FIXTURES_URL}/`);
      const section = page.locator('#kind-words');
      await expect(section).toHaveCount(1);
      const mobile = isMobileLayout(page.viewportSize()?.width ?? 0);
      await expect(section.locator('figure').filter({ visible: true })).toHaveCount(mobile ? 1 : 2);
      await expect(section.locator('.kw__logos')).toBeVisible({ visible: !mobile });
      await expect(section.locator('blockquote').filter({ visible: true }).first()).toContainText(
        mobile ? '[A real quote from a client about the result.]' : 'you delivered.]',
      );
    });

    test('layout guards pass with Kind words rendered', async ({ page }, info) => {
      await page.goto(`${FIXTURES_URL}/`);
      await revealAll(page);
      await settle(page);
      expect(await layoutViolations(page, { touch: isTouch(info.project.name) })).toEqual([]);
    });

    test('axe: zero violations with Kind words rendered', async ({ page }) => {
      await page.goto(`${FIXTURES_URL}/`);
      await revealAll(page);
      const r = await new AxeBuilder({ page })
        .include('#kind-words')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(r.violations.map((v) => v.id)).toEqual([]);
    });
  });
}
