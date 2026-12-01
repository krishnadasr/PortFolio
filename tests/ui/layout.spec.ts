import { THEMES, expect, freeze, isTouch, open, settle, test } from '../helpers/fixtures';
import { layoutViolations } from '../helpers/layout-guards';

const PAGES = ['/', '/privacy', '/404'];

for (const theme of THEMES) {
  test.describe(`layout guards · ${theme}`, () => {
    test.use({ theme });
    for (const path of PAGES) {
      test(`${path} passes every guard`, async ({ page }, info) => {
        await freeze(page);
        await open(page, path);
        await settle(page);
        expect(await layoutViolations(page, { touch: isTouch(info.project.name) })).toEqual([]);
      });
    }

    test('mobile menu open passes every guard', async ({ page }, info) => {
      const burger = page.getByRole('button', { name: 'Open menu' });
      await freeze(page);
      await open(page);
      test.skip(!(await burger.isVisible()), 'hamburger only below 1024 px');
      await burger.click();
      await settle(page);
      expect(await layoutViolations(page, { touch: isTouch(info.project.name) })).toEqual([]);
    });
  });
}
