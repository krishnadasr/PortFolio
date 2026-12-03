import {
  FIXTURES_URL,
  THEMES,
  expect,
  freeze,
  isTouch,
  open,
  revealAll,
  settle,
  test,
} from '../helpers/fixtures';
import { layoutViolations } from '../helpers/layout-guards';

// Notes exist only in the fixtures build (rule 6: hidden in production until real notes).
const PAGES = [
  '/',
  '/work',
  '/work/project-name',
  '/privacy',
  '/404',
  `${FIXTURES_URL}/`,
  `${FIXTURES_URL}/notes`,
  `${FIXTURES_URL}/notes/fast-client-site`,
];

for (const theme of THEMES) {
  test.describe(`layout guards · ${theme}`, () => {
    test.use({ theme });
    for (const path of PAGES) {
      test(`${path} passes every guard`, async ({ page }, info) => {
        await freeze(page, { clock: false });
        await open(page, path);
        await revealAll(page);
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
