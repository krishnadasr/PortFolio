import { THEMES, allowConsole, expect, open, test } from '../helpers/fixtures';

const BG = { dark: 'rgb(11, 11, 13)', light: 'rgb(247, 246, 243)' } as const;
const BG_TOKEN = { dark: '#0b0b0d', light: '#f7f6f3' } as const;

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });

    test('tokens resolve on <html>', async ({ page }) => {
      await open(page);
      expect(
        await page.evaluate(() =>
          getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(),
        ),
      ).toBe(BG_TOKEN[theme]);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    });

    test('no flash: the first paint already uses the saved theme', async ({
      page,
      consoleProblems,
    }) => {
      // Stop the page as soon as the document is parsed, before any app script runs.
      await page.route(/\.js$/, (r) => r.abort());
      await page.goto('/', { waitUntil: 'commit' });
      await page.waitForSelector('body');
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
        BG[theme],
      );
      allowConsole(
        consoleProblems,
        /ERR_FAILED|Failed to load|Loading failed|Failed to fetch|aborted/i,
      ); // scripts aborted on purpose
    });
  });
}

test.describe('system preference', () => {
  test.use({ theme: null });
  for (const scheme of ['light', 'dark'] as const) {
    test(`follows the system (${scheme}) when nothing is saved`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await open(page);
      await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
    });
  }
});

test.describe('toggle', () => {
  test.use({ theme: null });
  test('click in dark → light, persists after reload', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const toggle = page.getByRole('button', { name: 'Switch colour theme' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe('light');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('uses a View Transition when supported', async ({ page }) => {
    await open(page);
    const supported = await page.evaluate(() => typeof document.startViewTransition === 'function');
    test.skip(!supported, 'no View Transitions in this engine (cross-fade fallback)');
    await page.evaluate(() => {
      const w = window as unknown as { __vt: number };
      w.__vt = 0;
      const real = document.startViewTransition.bind(document);
      document.startViewTransition = ((cb: () => void) => {
        w.__vt++;
        return real(cb);
      }) as typeof document.startViewTransition;
    });
    await page.getByRole('button', { name: 'Switch colour theme' }).click();
    expect(await page.evaluate(() => (window as unknown as { __vt: number }).__vt)).toBe(1);
  });
});

test.describe('glass fallback', () => {
  test('reduced transparency: header pill solid --s2, no blur', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'prefers-reduced-transparency emulation needs CDP');
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
    });
    await open(page);
    const pill = page.locator('.hdr__pill');
    const s = await pill.evaluate((el) => {
      const cs = getComputedStyle(el);
      return {
        bf: cs.backdropFilter,
        bg: cs.backgroundColor,
        s2: getComputedStyle(document.documentElement).getPropertyValue('--s2').trim(),
      };
    });
    expect(s.bf).toBe('none');
    expect(s.bg).toBe('rgb(28, 28, 33)');
    expect(s.s2).toBe('#1c1c21');
  });
});
