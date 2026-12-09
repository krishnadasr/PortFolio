import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { DIST } from '../../scripts/lib';
import { PROFILE } from '../../src/content/profile';
import { expect, open, settle, test } from '../helpers/fixtures';

// WEEK-4-PLAN Task 3 (FR-39, FR-44): the lazy ⌘K menu and the console greeting.

const dialog = (page: Page) => page.locator('pf-command-menu dialog');
const input = (page: Page) => page.getByRole('combobox', { name: PROFILE.commandMenu.placeholder });
const theme = (page: Page) => page.evaluate(() => document.documentElement.dataset['theme']);
const options = (page: Page) => page.locator('#cm-list').getByRole('option');

async function openFromSearch(page: Page): Promise<void> {
  await page.locator('.hdr__search').click();
  await expect(dialog(page)).toBeVisible();
  await expect(input(page)).toBeFocused();
}

test('lazy: no menu chunk until opened; its gzipped size matches the footer label', async ({
  page,
}) => {
  const js = new Set<string>();
  page.on('response', (r) => {
    if (r.url().endsWith('.js')) js.add(r.url());
  });
  await open(page);
  await settle(page);
  await expect(page.locator('pf-command-menu')).toHaveCount(0);
  const before = new Set(js);
  await page.keyboard.press('Control+k');
  await expect(dialog(page)).toBeVisible();
  const chunks = [...js].filter((u) => !before.has(u));
  expect(chunks.length, 'the menu loads its own chunk on open').toBeGreaterThan(0);
  let gz = 0;
  // Sizes from the served files on disk (the same bytes), as check:bundle measures them.
  for (const u of chunks)
    gz += gzipSync(readFileSync(join(DIST, new URL(u).pathname)), { level: 9 }).length;
  const label = await page.locator('.cm__foot span').last().textContent();
  const kb = Number(/~(\d+(?:\.\d+)?) KB/.exec(label ?? '')?.[1]);
  // The claim must be true (rule 6): the label is the real size, rounded.
  expect(
    Math.abs(gz / 1024 - kb),
    `chunk is ${(gz / 1024).toFixed(2)} KB gzipped`,
  ).toBeLessThanOrEqual(0.5);
});

test('footer hints never break mid-phrase (each is one line at every width)', async ({ page }) => {
  await open(page);
  await openFromSearch(page);
  const lines = await page.locator('.cm__foot > span').evaluateAll((els) =>
    els.map((e) => {
      // Rendered text lines = distinct line tops of the text's client rects.
      const range = document.createRange();
      range.selectNodeContents(e);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    }),
  );
  expect(lines).toEqual([1, 1]);
});

test('empty query lists ACTIONS, GO TO, PROJECTS, LINKS in order', async ({ page }) => {
  await open(page);
  await openFromSearch(page);
  const groups = await page.locator('.cm__group').allTextContents();
  expect(groups.map((g) => g.trim())).toEqual(['ACTIONS', 'GO TO', 'PROJECTS', 'LINKS']);
});

test('filter: "co" → Copy email, Contact; "zzz" → no results', async ({ page }) => {
  await open(page);
  await openFromSearch(page);
  await input(page).fill('co');
  await expect(options(page)).toHaveText([/Copy email/, /Contact/]);
  await input(page).fill('zzz');
  await expect(options(page)).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'zzz' })).toHaveText(
    'No results for “zzz”',
  );
});

test('↑/↓ wrap; ↵ on the theme row switches theme, closes, refocuses the opener', async ({
  page,
}) => {
  await open(page);
  const before = await theme(page);
  await openFromSearch(page);
  const ids = await options(page).evaluateAll((els) => els.map((e) => e.id));
  await expect(input(page)).toHaveAttribute('aria-activedescendant', ids[0] ?? '');
  for (let i = 0; i < ids.length + 1; i++) await page.keyboard.press('ArrowDown');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', ids[1] ?? '');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(input(page)).toHaveAttribute('aria-activedescendant', ids.at(-1) ?? '');
  await input(page).fill('theme');
  await expect(options(page)).toHaveText([/Switch to (light|dark) theme/]);
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeHidden();
  await expect.poll(() => theme(page)).not.toBe(before);
  await expect(page.locator('.hdr__search')).toBeFocused();
});

test('T toggles theme only on an empty input; typing "t" just filters', async ({ page }) => {
  await open(page);
  const before = await theme(page);
  await openFromSearch(page);
  const all = await options(page).count();
  await page.keyboard.press('t');
  await expect.poll(() => options(page).count()).toBeLessThan(all);
  expect(await theme(page)).toBe(before);
  await expect(dialog(page)).toBeVisible();
  await input(page).fill('');
  await page.keyboard.press('Shift+T');
  await expect(dialog(page)).toBeHidden();
  await expect.poll(() => theme(page)).not.toBe(before);
});

test('G W goes to Work; Esc and a click outside close', async ({ page }) => {
  await open(page);
  await openFromSearch(page);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(page.locator('.hdr__search')).toBeFocused();
  await openFromSearch(page);
  await page.mouse.click(5, (page.viewportSize()?.height ?? 800) - 5);
  await expect(dialog(page)).toBeHidden();
  await openFromSearch(page);
  await page.keyboard.press('Shift+G');
  await page.keyboard.press('Shift+W');
  await expect(page).toHaveURL(/\/#work$/);
});

test('greeting: one console message after idle, production only, not in the SSR HTML', async ({
  page,
  request,
}) => {
  const logs: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'log') logs.push(m.text());
  });
  await open(page);
  await expect.poll(() => logs.length, { timeout: 10_000 }).toBe(1);
  expect(logs[0]).toContain(PROFILE.greeting.hello);
  expect(logs[0]).toContain('/#contact');
  await page.waitForTimeout(1000);
  expect(logs).toHaveLength(1);
  const html = await (await request.get('/')).text();
  expect(html).not.toContain(PROFILE.greeting.hello);
});
