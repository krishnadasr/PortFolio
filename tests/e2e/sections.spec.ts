import type { Page } from '@playwright/test';
import { SITE } from '../../src/content/site.config';
import {
  THEMES,
  expect,
  isMobileLayout,
  isTouch,
  open,
  revealAll,
  test,
} from '../helpers/fixtures';

// WEEK-2-PLAN Tasks 2–6: marquee, About, How I work, For recruiters, Services.

const cssVar = (page: Page, name: string) =>
  page.evaluate((n) => {
    const probe = document.createElement('span');
    probe.style.color = `var(${n})`;
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  }, name);

const width = (page: Page) => page.viewportSize()?.width ?? 0;

/** WCAG contrast of `fg` drawn at `opacity` over `bg` (both "rgb(r, g, b)"). */
function contrast(fg: string, bg: string, opacity = 1): number {
  const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const [f, b] = [rgb(fg), rgb(bg)];
  const mixed = f.map((v, i) => v * opacity + (b[i] ?? 0) * (1 - opacity));
  const lum = (c: number[]) => {
    const [r = 0, g = 0, bl = 0] = c.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [l1, l2] = [lum(mixed), lum(b)].sort((x, y) => y - x);
  return ((l1 ?? 0) + 0.05) / ((l2 ?? 0) + 0.05);
}

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });

    // ── Task 2 · Skills marquee (FR-46) ─────────────────────────────────────
    test.describe('marquee', () => {
      test('two copies, second aria-hidden, 45 s loop; absent below 768 px', async ({ page }) => {
        await open(page);
        const strip = page.locator('pf-marquee');
        if (width(page) < 768) {
          await expect(strip).toBeHidden();
          return;
        }
        const lists = strip.locator('ul');
        await expect(lists).toHaveCount(2);
        await expect(lists.nth(0)).toHaveAttribute('aria-label', 'Skills');
        await expect(lists.nth(1)).toHaveAttribute('aria-hidden', 'true');
        const duration = await strip
          .locator('.marq__track')
          .evaluate((e) => getComputedStyle(e).animationDuration);
        expect(duration).toBe('45s');
      });

      test('hover pauses the strip and turns the word amber', async ({ page }, info) => {
        test.skip(width(page) < 768 || isTouch(info.project.name), 'desktop pointer');
        await open(page);
        const word = page.locator('.marq__word').nth(1);
        await word.hover({ force: true }); // the strip moves by design: no stability wait
        const state = await page
          .locator('.marq__track')
          .evaluate((e) => e.getAnimations()[0]?.playState);
        expect(state).toBe('paused');
        expect(await word.evaluate((e) => getComputedStyle(e).color)).toBe(
          await cssVar(page, '--acc'),
        );
      });

      test('pauses while scrolled out of view', async ({ page }) => {
        test.skip(width(page) < 768, 'no marquee on mobile');
        await open(page);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await expect(page.locator('pf-marquee')).toHaveClass(/is-offscreen/);
        const state = await page
          .locator('.marq__track')
          .evaluate((e) => e.getAnimations()[0]?.playState);
        expect(state).toBe('paused');
      });
    });

    // ── Task 3 · About + stats (FR-10, FR-11) ───────────────────────────────
    test('About: 3 stat cards on desktop, 2 on mobile; board h2 size; amber plus', async ({
      page,
    }) => {
      await open(page);
      const mobile = isMobileLayout(width(page));
      await expect(page.locator('#about .stat').filter({ visible: true })).toHaveCount(
        mobile ? 2 : 3,
      );
      const size = await page
        .locator('#about h2')
        .evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      if (width(page) === 1440) expect(size).toBe(52);
      if (width(page) === 390 || width(page) === 360) expect(size).toBe(32);
      expect(await page.locator('.stat__plus').evaluate((e) => getComputedStyle(e).color)).toBe(
        await cssVar(page, '--acc'),
      );
    });

    // ── Task 4 · How I work (FR-12, FR-41) ──────────────────────────────────
    test.describe('How I work', () => {
      test('mobile: compact list of 5 inside About, no sticky column, no progress bar', async ({
        page,
      }) => {
        test.skip(!isMobileLayout(width(page)), 'mobile layout');
        await open(page);
        await expect(page.locator('#about .steps-m li')).toHaveCount(5);
        await expect(page.locator('#about .steps-m')).toBeVisible();
        await expect(page.locator('#how-i-work')).toBeHidden();
      });

      test('scroll-lit: row 2 at the viewport centre = step 2 of 5', async ({
        page,
        browserName,
      }) => {
        test.skip(isMobileLayout(width(page)), 'desktop layout');
        await open(page);
        const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
        test.skip(!supported || browserName !== 'chromium', 'scroll-driven animations (Chromium)');
        await page.evaluate(() => {
          const row = document.querySelectorAll<HTMLElement>('.hiw__row')[1];
          if (!row) return;
          const r = row.getBoundingClientRect();
          window.scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2);
        });
        await expect(page.locator('.hiw__status')).toHaveText(
          'STEP 2 OF 5 · LIGHTS UP AS YOU SCROLL',
        );
        const s = await page.evaluate(() => {
          const rows = [...document.querySelectorAll<HTMLElement>('.hiw__row')];
          const fill = document.querySelector('.hiw__fill')?.getBoundingClientRect();
          const track = document.querySelector('.hiw__track')?.getBoundingClientRect();
          const root = getComputedStyle(document.documentElement);
          return {
            opacity: rows.map((r) => getComputedStyle(r).opacity),
            n2: getComputedStyle(rows[1]?.querySelector('.hiw__n') as Element).color,
            fill: fill && track ? Math.round((fill.width / track.width) * 100) : -1,
            upcoming: root.getPropertyValue('--hiw-upcoming').trim(),
            passed: root.getPropertyValue('--hiw-passed').trim(),
          };
        });
        const { upcoming, passed } = s;
        expect(s.opacity.map(Number)).toEqual(
          [passed, 1, upcoming, upcoming, upcoming].map(Number),
        );
        expect(s.n2).toBe(await cssVar(page, '--acc'));
        expect(s.fill).toBe(40);

        // Owner decision (week-2 #13, closed week-3): states differ by colour and weight, and
        // every state passes 4.5:1 at its dimmed opacity on --bg.
        const [muted, acc, text, soft, bg] = await Promise.all(
          ['--muted', '--acc', '--text', '--soft', '--bg'].map((v) => cssVar(page, v)),
        );
        const states = await page.$$eval('.hiw__row', (rows) =>
          rows.map((r) => {
            const c = (sel: string) => getComputedStyle(r.querySelector(sel) as Element);
            return {
              n: c('.hiw__n').color,
              name: c('.hiw__name').color,
              w: c('.hiw__name').fontWeight,
              text: c('.hiw__text').color,
              o: Number(getComputedStyle(r).opacity),
            };
          }),
        );
        const sPassed = { n: muted, name: text, w: '500', text: muted };
        const sActive = { n: acc, name: text, w: '600', text: soft };
        const sUpcoming = { n: muted, name: muted, w: '500', text: muted };
        expect(states.map(({ n, name, w, text }) => ({ n, name, w, text }))).toEqual([
          sPassed,
          sActive,
          sUpcoming,
          sUpcoming,
          sUpcoming,
        ]);
        for (const st of states)
          for (const c of [st.n, st.name, st.text])
            expect(contrast(c, bg ?? '', st.o), `${c} at ${st.o} on ${bg}`).toBeGreaterThanOrEqual(
              4.5,
            );
      });

      test('sticky: the left column stays at 120 px while the rows scroll', async ({ page }) => {
        test.skip(width(page) !== 1440, 'desktop-1440');
        await open(page);
        const tops: number[] = [];
        for (const i of [2, 3, 4]) {
          await page.evaluate((i) => {
            const row = document.querySelectorAll<HTMLElement>('.hiw__row')[i];
            if (row) window.scrollTo(0, row.getBoundingClientRect().top + scrollY - 300);
          }, i);
          tops.push(
            await page.locator('.hiw__aside').evaluate((e) => e.getBoundingClientRect().top),
          );
        }
        expect(tops.map(Math.round)).toEqual([120, 120, 120]);
      });

      test('fallback without scroll-driven support: every row lit, bar full, "5 STEPS"', async ({
        page,
      }) => {
        test.skip(isMobileLayout(width(page)), 'desktop layout');
        await open(page);
        const supported = await page.evaluate(() => CSS.supports('animation-timeline: view()'));
        test.skip(supported, 'browser supports scroll-driven animations (see reduced motion)');
        await expectFallback(page);
      });
    });

    // ── Task 5 · For recruiters (FR-37) ─────────────────────────────────────
    test.describe('For recruiters', () => {
      test('4 facts from content; mobile card has no Copy email', async ({ page }) => {
        await open(page);
        const mobile = isMobileLayout(width(page));
        const card = mobile
          ? page.locator('[data-anchor="recruiters"]')
          : page.locator('#recruiters');
        await expect(card.locator('dt')).toHaveCount(4);
        await expect(card.getByRole('link', { name: 'Download resume ↓' })).toHaveAttribute(
          'href',
          SITE.resumeUrl,
        );
        await expect(card.getByRole('button', { name: 'Copy email' })).toHaveCount(mobile ? 0 : 1);
      });

      test('Copy email: clipboard, "Copied ✓", announcement, label back after 2 s', async ({
        page,
        context,
        browserName,
      }) => {
        test.skip(isMobileLayout(width(page)) || browserName !== 'chromium', 'desktop Chromium');
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        await open(page);
        const button = page.locator('#recruiters button');
        await button.click();
        await expect(button).toHaveText('Copied ✓');
        await expect(page.locator('#recruiters [aria-live="polite"]')).toHaveText('Email copied');
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(SITE.email);
        await expect(button).toHaveText('Copy email', { timeout: 3000 });
      });

      test('no Clipboard API and no execCommand: the email is shown as text', async ({ page }) => {
        test.skip(isMobileLayout(width(page)), 'desktop card');
        await page.addInitScript(() => {
          Object.defineProperty(navigator, 'clipboard', { value: undefined });
          document.execCommand = () => false;
        });
        await open(page);
        await page.locator('#recruiters button').click();
        await expect(page.locator('#recruiters .rec__email')).toHaveText(SITE.email);
      });
    });

    // ── Task 6 · Services accordion (FR-13–15, FR-40) ───────────────────────
    test.describe('Services', () => {
      const expanded = (page: Page) =>
        page
          .locator('#services .svc__btn')
          .evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-expanded')));

      test('row 01 open on load; one at a time; open row closes again', async ({ page }) => {
        await open(page);
        expect(await expanded(page)).toEqual(['true', 'false', 'false', 'false']);
        const rows = page.locator('#services .svc__btn');
        await rows.nth(2).click();
        await expect.poll(() => expanded(page)).toEqual(['false', 'false', 'true', 'false']);
        await rows.nth(2).click();
        await expect.poll(() => expanded(page)).toEqual(['false', 'false', 'false', 'false']);
      });

      test('keyboard: Space opens, Enter closes', async ({ page }) => {
        await open(page);
        const b = page.locator('#services .svc__btn').nth(1);
        await b.focus();
        await page.keyboard.press('Space');
        await expect(b).toHaveAttribute('aria-expanded', 'true');
        await page.keyboard.press('Enter');
        await expect(b).toHaveAttribute('aria-expanded', 'false');
      });

      test('number colour: open = --acc, closed = --line', async ({ page }) => {
        await open(page);
        const colours = await page
          .locator('#services .svc__n')
          .evaluateAll((ns) => ns.map((n) => getComputedStyle(n, '::before').color));
        const [acc, line] = [await cssVar(page, '--acc'), await cssVar(page, '--line')];
        expect(colours).toEqual([acc, line, line, line]);
      });

      test('"Start this project" lands on #contact (desktop); mobile has none', async ({
        page,
      }) => {
        await open(page);
        const cta = page.getByRole('link', { name: 'Start this project' });
        if (isMobileLayout(width(page))) {
          await expect(cta).toBeHidden();
          await expect(page.locator('#services .svc__card').filter({ visible: true })).toHaveCount(
            2,
          );
          await expect(
            page.locator('#services').getByText('TIMELINE', { exact: true }),
          ).toBeVisible();
          await expect(page.locator('#services').getByText('FROM', { exact: true })).toBeVisible();
          return;
        }
        await revealAll(page); // no reveal tween moving the row under the pointer
        await cta.click();
        await expect.poll(() => page.evaluate(() => location.hash)).toBe('#contact');
        await expect
          .poll(() =>
            page.locator('#contact').evaluate((e) => Math.round(e.getBoundingClientRect().top)),
          )
          .toBeLessThan(200);
      });
    });
  });
}

async function expectFallback(page: Page): Promise<void> {
  const s = await page.evaluate(() => {
    const fill = document.querySelector('.hiw__fill')?.getBoundingClientRect();
    const track = document.querySelector('.hiw__track')?.getBoundingClientRect();
    return {
      opacity: [...document.querySelectorAll('.hiw__row')].map((r) => getComputedStyle(r).opacity),
      fill: fill && track ? Math.round((fill.width / track.width) * 100) : -1,
    };
  });
  expect(s.opacity).toEqual(['1', '1', '1', '1', '1']);
  expect(s.fill).toBe(100);
  await expect(page.locator('.hiw__status')).toHaveText('5 STEPS');
}

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('How I work falls back to the static list', async ({ page }) => {
    test.skip(isMobileLayout(width(page)), 'desktop layout');
    await open(page);
    await page.evaluate(() => document.getElementById('how-i-work')?.scrollIntoView());
    await expectFallback(page);
  });

  test('marquee is static, second copy hidden', async ({ page }) => {
    test.skip(width(page) < 768, 'no marquee on mobile');
    await open(page);
    expect(await page.locator('.marq__track').evaluate((e) => e.getAnimations().length)).toBe(0);
    await expect(page.locator('.marq__list').nth(1)).toBeHidden();
  });

  test('accordion toggles instantly', async ({ page }) => {
    await open(page);
    await page.locator('#services .svc__btn').nth(1).click();
    const panel = page.locator('#svc-panel-1');
    const running = await panel.evaluate(
      (p) => p.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
    expect(running).toBe(0);
    expect(await panel.evaluate((p) => getComputedStyle(p).visibility)).toBe('visible');
  });
});

test('"I’m hiring" focuses the recruiters heading (desktop) or card (mobile)', async ({ page }) => {
  await open(page);
  await page.getByRole('link', { name: /I’m hiring/ }).click();
  const focused = page.locator(
    isMobileLayout(width(page)) ? '[data-anchor="recruiters"]' : '#recruiters h2',
  );
  await expect(focused).toBeFocused();
});

test('every pfReveal section ends visible on every project', async ({ page }) => {
  await open(page);
  await revealAll(page);
  await expect(page.locator('#services h2')).toHaveCSS('opacity', '1');
});
