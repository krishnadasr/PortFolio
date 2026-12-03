import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIXTURES_URL, THEMES, allowConsole, expect, open, test } from '../helpers/fixtures';

// WEEK-4-PLAN Task 1 (FR-47): Notes. Production has no published note (rule 6: hidden); the
// fixtures build has three published notes and one draft (tests/fixtures/content/notes).

const DIST = 'dist/portfolio/browser';
const FX_DIST = 'dist/fixtures/browser';
const NEWEST = ['fast-client-site', 'angular-ssg-portfolio', 'seo-basics'];

test.describe('production: no published notes (rule 6)', () => {
  test('no section, no nav link, no /notes route, feed or sitemap entry', async ({
    page,
  }, info) => {
    await open(page, '/');
    await expect(page.locator('#notes')).toHaveCount(0);
    await expect(page.locator('a[href="/notes"], a[href="/#notes"]')).toHaveCount(0);
    if (info.project.name !== 'desktop-1440') return;
    expect(existsSync(join(DIST, 'notes'))).toBe(false);
    expect(readFileSync(join(DIST, 'sitemap.xml'), 'utf8')).not.toContain('/notes');
  });

  test('/notes is the 404 page', async ({ page, consoleProblems }) => {
    const res = await page.goto('/notes');
    allowConsole(consoleProblems, /status of 404/);
    expect(res?.status()).toBe(404);
  });
});

test('fixtures: prerendered files — feed, routes, share images, no draft', async ({}, info) => {
  test.skip(info.project.name !== 'desktop-1440', 'file check once');
  const rss = readFileSync(join(FX_DIST, 'notes', 'rss.xml'), 'utf8');
  expect(rss).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\s*<rss version="2.0"/);
  expect([...rss.matchAll(/<link>[^<]*\/notes\/([^<]+)<\/link>/g)].map((m) => m[1])).toEqual(
    NEWEST,
  );
  expect(existsSync(join(FX_DIST, 'notes', 'unpublished-draft'))).toBe(false);
  // The fixtures build has no postbuild sitemap; its prerendered route list is the sitemap's source.
  const routes = readFileSync('dist/fixtures/prerendered-routes.json', 'utf8');
  for (const slug of NEWEST) expect(routes).toContain(`/notes/${slug}`);
  expect(routes).not.toContain('unpublished-draft');
  for (const slug of NEWEST) {
    const html = readFileSync(join(FX_DIST, 'notes', slug, 'index.html'), 'utf8');
    expect(html.match(/<h1[\s>]/g), slug).toHaveLength(1);
    const ld = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/g),
    ].map((m) => JSON.parse(m[1] ?? '{}') as Record<string, unknown>);
    const post = ld.find((d) => d['@type'] === 'BlogPosting');
    expect(post, slug).toBeTruthy();
    expect(post?.['url']).toMatch(new RegExp(`/notes/${slug}$`));
    expect((post?.['author'] as Record<string, unknown>)['@type']).toBe('Person');
    if (slug === 'fast-client-site') expect(html).toContain('<pre class="shiki');
    const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? '';
    expect(existsSync(join(FX_DIST, new URL(og).pathname)), og).toBe(true);
  }
});

for (const theme of THEMES) {
  test.describe(`fixtures: notes · ${theme}`, () => {
    test.use({ theme });

    test('home: 3 cards from 1024 px, 2 below, newest first; nav has Notes', async ({
      page,
    }, info) => {
      await open(page, `${FIXTURES_URL}/`);
      const cards = page.locator('#notes .nt__card');
      await cards.first().scrollIntoViewIfNeeded();
      const visible = await cards.evaluateAll((els) =>
        els
          .filter((e) => getComputedStyle(e).display !== 'none')
          .map((e) => e.getAttribute('href')),
      );
      const n = (info.project.use.viewport?.width ?? 1440) < 1024 ? 2 : 3; // HomeMobile layout below lg
      expect(visible).toEqual(NEWEST.slice(0, n).map((s) => `/notes/${s}`));
      await expect(page.locator('#notes .nt__meta').first()).toHaveText('28 NOV 2026 · 5 MIN');
      await expect(page.locator('.hdr__link', { hasText: 'Notes' })).toHaveCount(1);
    });

    test('/notes lists every published note newest first under one h1', async ({ page }) => {
      await open(page, `${FIXTURES_URL}/notes`);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('.nt__card')).toHaveCount(3);
      expect(
        await page.locator('.nt__card').evaluateAll((e) => e.map((a) => a.getAttribute('href'))),
      ).toEqual(NEWEST.map((s) => `/notes/${s}`));
      await expect(page.locator('link[rel="alternate"][type="application/rss+xml"]')).toHaveCount(
        1,
      );
    });

    test('post: highlighted code with no client JS, newer/older links, back to all notes', async ({
      page,
    }) => {
      const shiki: string[] = [];
      page.on('request', (r) => /shiki/i.test(r.url()) && shiki.push(r.url()));
      await open(page, `${FIXTURES_URL}/notes/angular-ssg-portfolio`);
      await expect(page.locator('h1')).toHaveText(/./);
      await expect(page.locator('.pp__back')).toHaveAttribute('href', '/notes');
      await expect(page.locator('.pp__step')).toHaveCount(2);
      await expect(page.locator('.pp__step').first()).toHaveAttribute(
        'href',
        '/notes/fast-client-site',
      );
      await expect(page.locator('.pp__step--next')).toHaveAttribute('href', '/notes/seo-basics');

      await open(page, `${FIXTURES_URL}/notes/fast-client-site`);
      const token = page.locator('.prose pre.shiki span[style*="--shiki"]').first();
      await expect(token).toBeVisible();
      const want = theme === 'dark' ? '--shiki-dark' : '--shiki-light';
      const [color, expected] = await token.evaluate((el, v) => {
        const probe = document.createElement('span');
        probe.style.color = getComputedStyle(el).getPropertyValue(v);
        document.body.append(probe);
        const c = getComputedStyle(probe).color;
        probe.remove();
        return [getComputedStyle(el).color, c];
      }, want);
      expect(color).toBe(expected);
      expect(shiki, 'highlighting is build-time only').toEqual([]);
    });
  });
}
