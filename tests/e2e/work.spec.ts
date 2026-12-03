import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from '@playwright/test';
import {
  FIXTURES_URL,
  THEMES,
  expect,
  isMobileLayout,
  isTouch,
  open,
  test,
} from '../helpers/fixtures';

// WEEK-3-PLAN Tasks 1–2 (FR-24–28, FR-35, FR-42): projects pipeline and Home 02 Selected work.

const DIST = 'dist/portfolio/browser';
const SLUGS = ['project-name', 'project-2', 'project-3', 'project-4', 'project-5', 'project-6'];
const width = (page: Page) => page.viewportSize()?.width ?? 0;
const once = (name: string) => name !== 'desktop-1440';

/** Desktop List view (fine pointer ≥ 1024 px) vs cards (mobile, touch). */
const listView = (page: Page, project: string) => !isMobileLayout(width(page)) && !isTouch(project);

const work = (page: Page) => page.locator('#work');
const chip = (page: Page, name: string) =>
  work(page)
    .locator('.work__chip', { hasText: new RegExp(`^\\s*${name}\\s*$`) })
    .first();

async function gotoWork(page: Page, base = '', path = '/'): Promise<Locator> {
  await open(page, `${base}${path}`);
  const w = work(page);
  await w.scrollIntoViewIfNeeded();
  await expect(w.locator('.work__chip').first()).toBeVisible();
  return w;
}

/** Click a filter until the live region confirms it (the first click may land before hydration). */
async function pick(page: Page, name: string, count: number): Promise<void> {
  await expect(async () => {
    await chip(page, name).click();
    await expect(work(page).locator('[aria-live]')).toHaveText(`${count} projects`, {
      timeout: 500,
    });
  }).toPass({ timeout: 10_000 });
  await expect(chip(page, name)).toHaveAttribute('aria-pressed', 'true');
}

test.describe('Task 1 · pipeline output', () => {
  test('one prerendered page per project, no content tooling in browser chunks', async ({}, info) => {
    test.skip(once(info.project.name), 'file check once');
    for (const slug of SLUGS) expect(existsSync(join(DIST, 'work', slug, 'index.html'))).toBe(true);
    const js = readdirSync(DIST).filter((f) => f.endsWith('.js'));
    for (const f of js) {
      const src = readFileSync(join(DIST, f), 'utf8');
      expect(src, f).not.toMatch(/gray-matter|shiki|marked\.js|new Marked\(|Lexer\.lex/);
    }
  });

  test('placeholder media: the board mock, no <img>, no broken requests', async ({ page }) => {
    const broken: string[] = [];
    page.on('response', (r) => r.status() >= 400 && broken.push(r.url()));
    await gotoWork(page);
    await expect(work(page).locator('img')).toHaveCount(0);
    expect(await work(page).locator('.frame__mock').count()).toBeGreaterThan(0);
    await expect(work(page).locator('video')).toHaveCount(0);
    expect(broken).toEqual([]);
  });
});

for (const theme of THEMES) {
  test.describe(`Selected work · ${theme}`, () => {
    test.use({ theme });

    test('filters: counts 6/2/2/1/1, live region, aria-pressed', async ({ page }) => {
      await gotoWork(page);
      const cards = work(page).locator('.card');
      await expect(cards).toHaveCount(6);
      for (const [name, n] of [
        ['Websites', 2],
        ['Web apps', 2],
        ['Landing pages', 1],
        ['E-commerce', 1],
        ['All', 6],
      ] as const) {
        await pick(page, name, n);
        await expect(cards).toHaveCount(n);
      }
    });

    test('Websites hides the featured card; Web apps keeps it with one row', async ({
      page,
    }, info) => {
      test.skip(!listView(page, info.project.name), 'List view only');
      await gotoWork(page);
      const rows = work(page).locator('.row__name');
      await pick(page, 'Websites', 2);
      await expect(work(page).locator('.feat')).toHaveCount(0);
      await expect(rows).toHaveText(['[Project 2]', '[Project 6]']);
      await pick(page, 'Web apps', 2);
      await expect(work(page).locator('.feat')).toBeVisible();
      await expect(rows).toHaveText(['[Project 3]']);
    });

    test('mobile: 3 cards, Load more adds 3, focus moves, button gone', async ({ page }) => {
      test.skip(!isMobileLayout(width(page)), 'HomeMobile only');
      await gotoWork(page);
      const visible = work(page).locator('.card').filter({ visible: true });
      await expect(visible).toHaveCount(3);
      const more = work(page).getByRole('button', { name: 'Load more projects' });
      await expect(async () => {
        await more.click();
        await expect(visible).toHaveCount(6, { timeout: 500 });
      }).toPass({ timeout: 10_000 });
      await expect(more).toHaveCount(0);
      await expect(work(page).locator('.card__link').nth(3)).toBeFocused();
    });

    test('desktop: "View all projects →" links to /work; toggle exposes aria-pressed', async ({
      page,
    }, info) => {
      await gotoWork(page);
      const all = work(page).locator('.work__all');
      // HomeMobile has no "View all" (Load more instead).
      if (isMobileLayout(width(page))) return expect(all).toBeHidden();
      await expect(work(page).getByRole('link', { name: 'View all projects →' })).toHaveAttribute(
        'href',
        '/work',
      );
      const toggle = work(page).locator('.work__views');
      if (!listView(page, info.project.name)) return expect(toggle).toBeHidden();
      await expect(toggle.getByRole('button', { name: 'List' })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });
  });
}

test.describe('Grid/List view', () => {
  test('Grid shows cards in 3 columns, persists across reloads, no layout flash', async ({
    page,
  }, info) => {
    test.skip(!listView(page, info.project.name), 'fine pointer ≥ 1024 px');
    await gotoWork(page);
    const grid = work(page).getByRole('button', { name: 'Grid' });
    await expect(async () => {
      await grid.click();
      await expect(grid).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
    }).toPass({ timeout: 10_000 });
    await expect(work(page).locator('.work__list')).toBeHidden();
    const cards = work(page).locator('.card').filter({ visible: true });
    // Featured stays the big card on top; the grid holds the other 5.
    await expect(cards).toHaveCount(5);
    const cols = width(page) >= 1280 ? 3 : 2;
    const tops = await cards.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().top));
    expect(tops.slice(0, cols).every((t) => t === tops[0])).toBe(true);
    expect(tops[cols]).toBeGreaterThan(tops[0] ?? 0);
    await page.reload();
    // Applied before first paint by the inline script (index.html), before hydration.
    expect(await page.evaluate(() => document.documentElement.dataset['workView'])).toBe('grid');
    await expect(work(page).locator('.work__list')).toBeHidden();
    await expect(work(page).getByRole('button', { name: 'Grid' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});

// WEEK-4-PLAN Task 0: Work hydrates on viewport; event replay must deliver clicks made before it.
test.describe('no lost clicks: filter + Grid clicked before Work hydrates', () => {
  interface Log {
    dcl: number;
    clicks: { t: number; dehydrated: boolean }[];
  }
  test.beforeEach(async ({ page }, info) => {
    test.skip(!listView(page, info.project.name), 'Grid toggle: fine pointer ≥ 1024 px');
    await page.addInitScript(() => {
      const log: Log = { dcl: 0, clicks: [] };
      (window as unknown as { __log: Log }).__log = log;
      document.addEventListener('DOMContentLoaded', () => (log.dcl = performance.now()));
      // jsaction is on server-rendered elements until their @defer block hydrates.
      document.addEventListener(
        'click',
        (e) =>
          log.clicks.push({
            t: performance.now(),
            dehydrated: !!(e.target as Element).closest?.('[jsaction]'),
          }),
        true,
      );
    });
  });

  async function expectApplied(page: Page): Promise<Log> {
    await page.waitForFunction(
      () => (window as unknown as { __log: Log }).__log.clicks.length >= 2,
    );
    const log = await page.evaluate(() => (window as unknown as { __log: Log }).__log);
    expect(log.clicks).toHaveLength(2);
    await expect(work(page).locator('[aria-live]')).toHaveText('2 projects');
    await expect(chip(page, 'Web apps')).toHaveAttribute('aria-pressed', 'true');
    const grid = work(page).getByRole('button', { name: 'Grid' });
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await expect(work(page).locator('.work__list')).toBeHidden();
    return log;
  }

  test('clicks 20 ms after DOMContentLoaded are replayed', async ({ page }) => {
    await page.addInitScript(() =>
      document.addEventListener('DOMContentLoaded', () => {
        // Same listener as the DCL stamp: Angular's hydration microtasks run between listeners.
        (window as unknown as { __log: Log }).__log.dcl = performance.now();
        // A separate task, as real input is (BLOCKERS week-4 #1: WebKit, < 10 ms after DCL).
        setTimeout(() => {
          const w = document.getElementById('work');
          [...(w?.querySelectorAll<HTMLElement>('.work__chip') ?? [])]
            .find((c) => c.textContent?.trim() === 'Web apps')
            ?.click();
          [...(w?.querySelectorAll<HTMLElement>('.work__views button') ?? [])]
            .find((c) => c.textContent?.trim() === 'Grid')
            ?.click();
          // Bring Work into view only now: that is what starts its (viewport) hydration.
          w?.scrollIntoView({ behavior: 'instant' });
        }, 20);
      }),
    );
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const log = await expectApplied(page);
    expect(
      log.clicks.every((c) => c.dehydrated),
      'both clicks landed before hydration',
    ).toBe(true);
    // Scheduled at DCL + 20 ms; when they actually run depends on how long hydration holds the
    // main thread on the test machine, so the delay is recorded, and "before hydration" is asserted.
    test.info().annotations.push({
      type: 'ms after DCL',
      description: (Math.max(...log.clicks.map((c) => c.t)) - log.dcl).toFixed(0),
    });
  });

  test('real mouse clicks right after DOMContentLoaded are replayed', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    // Raw mouse input, exactly once, no retries and no actionability wait (the reveal animation
    // would hold locator.click() until well after hydration).
    const tap = async (l: Locator) => {
      await l.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const b = await l.boundingBox();
      if (b) await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    };
    await tap(chip(page, 'Web apps'));
    await tap(work(page).getByRole('button', { name: 'Grid' }));
    const log = await expectApplied(page);
    test.info().annotations.push({
      type: 'clicks before hydration',
      description: String(log.clicks.filter((c) => c.dehydrated).length),
    });
  });
});
test.describe('List view hover preview', () => {
  test('follows the cursor, rotated −3°, inside the list, hidden on leave', async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'desktop-1440', 'desktop 1440 (as drawn)');
    await gotoWork(page);
    const list = work(page).locator('.work__list');
    const preview = list.locator('pf-work-preview');
    await expect(preview).toHaveAttribute('aria-hidden', 'true');
    await expect(preview).toHaveCSS('pointer-events', 'none');
    await expect(preview).toHaveAttribute('data-overlap-ok', '');
    await expect(list.getByText('FOLLOWS CURSOR')).toHaveCount(0);
    const row = list.locator('.row').first();
    const box = (await row.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    const y = box.y + box.height / 2;
    await expect(async () => {
      await page.mouse.move(box.x + 300, y);
      await page.mouse.move(box.x + 310, y);
      await expect(preview).toHaveCSS('opacity', '1', { timeout: 500 });
    }).toPass({ timeout: 10_000 });
    expect(await preview.evaluate((e) => getComputedStyle(e).rotate)).toBe('-3deg');
    const at = async () => (await preview.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    const before = await at();
    await page.mouse.move(box.x + 510, y, { steps: 5 });
    await expect.poll(async () => (await at()).x - before.x, { timeout: 500 }).toBeCloseTo(200, -1);
    // Inside the list even at its right edge.
    const l = (await list.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.move(l.x + l.width - 2, y, { steps: 3 });
    await page.waitForTimeout(600);
    const p = await at();
    // Rotation adds a few px to the bounding box; the unrotated card is clamped inside.
    expect(p.x + p.width).toBeLessThanOrEqual(l.x + l.width + 12);
    await page.mouse.move(l.x + 10, l.y - 60);
    await expect(preview).toHaveCSS('opacity', '0');
  });

  test('touch and < 1024 px: no list, no preview', async ({ page }, info) => {
    test.skip(listView(page, info.project.name), 'cards layouts only');
    await gotoWork(page);
    await expect(work(page).locator('.work__list')).toBeHidden();
    await expect(work(page).locator('.work__views')).toBeHidden();
    await expect(work(page).locator('.card').first()).toBeVisible();
  });
});

test.describe('sneak peeks (fixtures build)', () => {
  const playing = (page: Page) =>
    page.evaluate(() => [...document.querySelectorAll('video')].filter((v) => !v.paused).length);

  test('no video request on load; hover plays one peek at a time', async ({ page }, info) => {
    test.skip(!listView(page, info.project.name), 'hover = fine pointer');
    const videos: string[] = [];
    page.on('request', (r) => /\.(webm|mp4)/.test(r.url()) && videos.push(r.url()));
    await gotoWork(page, FIXTURES_URL);
    await page.waitForTimeout(500);
    expect(videos).toEqual([]);
    for (const v of await work(page).locator('video').all())
      await expect(v).toHaveAttribute('preload', 'none');
    const feat = work(page).locator('.feat');
    await expect(async () => {
      await page.mouse.move(0, 0);
      await feat.hover();
      expect(await playing(page)).toBe(1);
    }).toPass({ timeout: 10_000 });
    const row = work(page).locator('.row').first();
    await row.hover();
    await expect.poll(() => playing(page)).toBe(1);
    expect(await feat.locator('video').evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    await page.mouse.move(0, 0);
    await expect.poll(() => playing(page)).toBe(0);
  });

  test('touch: the card ≥ 60 % in view plays, one at a time', async ({ page }, info) => {
    test.skip(!isTouch(info.project.name), 'touch projects');
    await gotoWork(page, FIXTURES_URL);
    const cards = work(page).locator('.card');
    await cards.nth(0).scrollIntoViewIfNeeded();
    await expect.poll(() => playing(page), { timeout: 10_000 }).toBe(1);
    await cards.nth(1).evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await expect
      .poll(
        () =>
          cards
            .nth(1)
            .locator('video')
            .evaluate((v: HTMLVideoElement) => !v.paused),
        {
          timeout: 10_000,
        },
      )
      .toBe(true);
    expect(await playing(page)).toBe(1);
  });

  for (const mode of ['reduced motion', 'Save-Data'] as const) {
    test(`${mode}: no autoplay, poster + play button`, async ({ page }, info) => {
      test.skip(once(info.project.name) && info.project.name !== 'mobile-390', 'two projects');
      if (mode === 'reduced motion') await page.emulateMedia({ reducedMotion: 'reduce' });
      else
        await page.addInitScript(() =>
          Object.defineProperty(navigator, 'connection', { value: { saveData: true } }),
        );
      const videos: string[] = [];
      page.on('request', (r) => /\.(webm|mp4)/.test(r.url()) && videos.push(r.url()));
      await gotoWork(page, FIXTURES_URL);
      const card = isTouch(info.project.name)
        ? work(page).locator('.card').first()
        : work(page).locator('.feat');
      await card.scrollIntoViewIfNeeded();
      if (!isTouch(info.project.name)) await card.hover();
      await page.waitForTimeout(800);
      expect(await playing(page)).toBe(0);
      expect(videos).toEqual([]);
      await expect(card.locator('img').first()).toBeVisible();
      const play = card.getByRole('button', { name: /^Play preview/ });
      await play.click();
      await expect.poll(() => playing(page)).toBe(1);
      await expect(play).toHaveAttribute('aria-pressed', 'true');
    });
  }
});

// WEEK-3-PLAN Task 3 (FR-27): /work, composed from approved parts.
test.describe('/work page', () => {
  test('one h1, every fixture project, title, meta, canonical, CTA band', async ({ page }) => {
    await gotoWork(page, FIXTURES_URL, '/work');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText('Projects I’ve shipped');
    await expect(page).toHaveTitle('Projects — [Your Name]');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /Websites, web apps/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/work$/);
    await expect(work(page).locator('.card')).toHaveCount(6);
    // Every project is on screen: featured card + 5 rows (List view) or 6 cards.
    const shown = work(page).locator('.feat, .row, .card').filter({ visible: true });
    await expect(shown).toHaveCount(6);
    await expect(work(page).locator('.work__more, .work__all')).toHaveCount(0);
    const cta = page.locator('.cta');
    await expect(cta.locator('h2')).toHaveText(/Need something\s*like this\?/);
    await expect(cta.getByRole('link', { name: 'Start a project →' })).toHaveAttribute(
      'href',
      '/#contact',
    );
    // The global footer (not the project page's slim one).
    await expect(page.locator('footer.ftr')).not.toHaveClass(/ftr--slim/);
  });

  test('mobile: every card shown, no Load more', async ({ page }) => {
    test.skip(!isMobileLayout(width(page)), 'HomeMobile layout');
    await gotoWork(page, '', '/work');
    await expect(work(page).locator('.card').filter({ visible: true })).toHaveCount(6);
  });

  test('filters and the view toggle behave as on home', async ({ page }, info) => {
    await gotoWork(page, '', '/work');
    await pick(page, 'Websites', 2);
    await expect(work(page).locator('.card')).toHaveCount(2);
    if (!listView(page, info.project.name)) return;
    await expect(work(page).locator('.row__name')).toHaveText(['[Project 2]', '[Project 6]']);
    const grid = work(page).getByRole('button', { name: 'Grid' });
    await grid.click();
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await expect(work(page).locator('.work__list')).toBeHidden();
  });
});

test('card hover: lifts 4 px and the hairline turns amber (fine pointer)', async ({
  page,
}, info) => {
  test.skip(!listView(page, info.project.name), 'fine pointer');
  await gotoWork(page);
  const feat = work(page).locator('.feat');
  await feat.scrollIntoViewIfNeeded();
  const y = async () => (await feat.boundingBox())?.y ?? 0;
  const ring = () =>
    feat.evaluate((e) => {
      const cs = getComputedStyle(e, '::before');
      return { opacity: cs.opacity, color: cs.borderTopColor };
    });
  const before = await y();
  expect((await ring()).opacity).toBe('0');
  await feat.hover({ position: { x: 40, y: 40 } });
  await expect.poll(async () => before - (await y())).toBeCloseTo(4, 0);
  await expect.poll(async () => (await ring()).opacity).toBe('1');
  expect((await ring()).color).toBe('rgb(245, 181, 68)');
});
