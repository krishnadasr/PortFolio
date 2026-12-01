import { THEMES, expect, freeze, isTouch, open, settle, test } from '../helpers/fixtures';

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });

    test('CTAs jump to #contact and #recruiters', async ({ page }) => {
      await open(page);
      await page.locator('.hero__cta').first().click();
      await expect(page).toHaveURL(/#contact$/);
      await page.locator('.hero__cta--2').click();
      await expect(page).toHaveURL(/#recruiters$/);
    });

    test('first view: header, badge, h1, role line, both CTAs and speed proof fit without scrolling', async ({
      page,
    }) => {
      await freeze(page);
      const t0 = Date.now();
      await page.goto('/');
      const items = [
        page.locator('.hdr__pill'),
        page.locator('.hero__badge').filter({ visible: true }),
        page.locator('h1'),
        page.locator('.hero__role'),
        page.locator('.hero__cta').first(),
        page.locator('.hero__cta--2'),
        page.locator('.proof'),
      ];
      await expect(page.locator('.proof')).toHaveClass(/is-ready/, { timeout: 1500 });
      await settle(page);
      expect(Date.now() - t0).toBeLessThan(3000);
      expect(await page.evaluate(() => document.fonts.check('600 16px Geist'))).toBe(true);
      const vh = page.viewportSize()?.height ?? 0;
      const vw = page.viewportSize()?.width ?? 0;
      const fold = await page.evaluate(() => scrollY);
      expect(fold).toBe(0);
      for (const item of items) {
        const b = await item.boundingBox();
        expect(b, String(item)).not.toBeNull();
        if (!b) continue;
        test
          .info()
          .annotations.push({ type: 'box', description: `${item}: ${Math.round(b.y + b.height)}` });
        const relevant = vw === 390 || vw === 1440 || vw === 360;
        if (relevant) {
          expect(b.y, String(item)).toBeGreaterThanOrEqual(0);
          expect(b.y + b.height, String(item)).toBeLessThanOrEqual(vh);
        }
      }
    });

    test('speed proof shows the measured (stubbed) time', async ({ page }) => {
      await freeze(page);
      await open(page);
      await expect(page.locator('.proof__value')).toHaveText('0.6 s');
      await expect(page.locator('.proof')).toBeVisible();
    });

    test('avatar: glasses + wave in dark, sunglasses and no wave in light', async ({ page }) => {
      await open(page);
      const dark = page.locator('.av--dark');
      const light = page.locator('.av--light');
      if (theme === 'dark') {
        await expect(dark).toBeVisible();
        await expect(light).toBeHidden();
        await expect(dark).toHaveAttribute('aria-label', /waving/);
      } else {
        await expect(light).toBeVisible();
        await expect(dark).toBeHidden();
        await expect(light.locator('.wave')).toHaveCount(0);
        await expect(light).toHaveAttribute('aria-label', /sunglasses/);
      }
    });
  });
}

test.describe('magnetic CTA', () => {
  test('follows a fine pointer by at most 6 px', async ({ page }, info) => {
    test.skip(isTouch(info.project.name), 'fine pointer only');
    await open(page);
    await settle(page);
    const cta = page.locator('.hero__cta').first();
    const b = await cta.boundingBox();
    if (!b) throw new Error('no CTA');
    await page.mouse.move(b.x + b.width / 2 + 100, b.y + b.height / 2);
    await page.mouse.move(b.x + b.width / 2 + 100, b.y + b.height / 2 + 1);
    await page.waitForTimeout(600);
    const t = await cta.evaluate((el) => el.style.translate);
    const [x = 0, y = 0] = t.split(' ').map((v) => parseFloat(v));
    const d = Math.hypot(x, y);
    expect(d).toBeGreaterThan(0);
    expect(Math.abs(x)).toBeLessThanOrEqual(6);
    expect(Math.abs(y)).toBeLessThanOrEqual(6);
  });

  test('does not move on touch', async ({ page }, info) => {
    test.skip(!isTouch(info.project.name), 'touch only');
    await open(page);
    const cta = page.locator('.hero__cta').first();
    await cta.tap();
    expect(await cta.evaluate((el) => el.style.translate)).toBe('');
  });
});

test.describe('performance', () => {
  test('LCP < 2.0 s and CLS < 0.05 over 3 loads', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'desktop-1440 only');
    for (let i = 0; i < 3; i++) {
      await page.goto(`/?run=${i}`);
      await settle(page);
      const m = await page.evaluate(
        () =>
          new Promise<{ lcp: number; cls: number }>((resolve) => {
            let lcp = 0;
            let cls = 0;
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) lcp = e.startTime;
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            new PerformanceObserver((l) => {
              for (const e of l.getEntries() as (PerformanceEntry & {
                value: number;
                hadRecentInput: boolean;
              })[])
                if (!e.hadRecentInput) cls += e.value;
            }).observe({ type: 'layout-shift', buffered: true });
            setTimeout(() => resolve({ lcp, cls }), 300);
          }),
      );
      expect(m.lcp, `run ${i} LCP`).toBeGreaterThan(0);
      expect(m.lcp, `run ${i} LCP`).toBeLessThan(2000);
      expect(m.cls, `run ${i} CLS`).toBeLessThan(0.05);
    }
  });
});
