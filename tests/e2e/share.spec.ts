import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { renderCard } from '../../scripts/share-images';
import { diffPngs } from '../helpers/compare';
import { expect, test } from '../helpers/fixtures';

// WEEK-3-PLAN Task 5 (FR-49, SEO-3): share images.

const DIST = 'dist/portfolio/browser';
const OUT = 'tests/.tmp/design-compare';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-1440', 'file checks once'));

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? pages(p) : f === 'index.html' ? [p] : [];
  });
}

test('every prerendered page: og:image = twitter:image, absolute, a 1200×630 PNG in dist', () => {
  const files = pages(DIST);
  expect(files.length).toBeGreaterThanOrEqual(10);
  for (const f of files) {
    const html = readFileSync(f, 'utf8');
    const og = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1] ?? '';
    expect(og, f).toMatch(/^https:\/\/[^/]+\/og\/.+\.png$/);
    expect(html).toContain(`<meta name="twitter:image" content="${og}"`);
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image"');
    expect(html).toContain('<meta property="og:image:width" content="1200"');
    const png = PNG.sync.read(readFileSync(join(DIST, new URL(og).pathname)));
    expect([png.width, png.height], f).toEqual([1200, 630]);
  }
});

test('placeholder featured project vs the ShareImage board: ≤ 3 % pixel diff', () => {
  const site = PNG.sync.read(readFileSync(join(DIST, 'og/work/project-name.png')));
  const board = PNG.sync.read(readFileSync('design/reference/png/ShareImage.png'));
  const { ratio, sideBySide } = diffPngs(board, site);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'ShareImage.compare.png'), PNG.sync.write(sideBySide));
  test
    .info()
    .annotations.push({ type: 'diff', description: `ShareImage: ${(ratio * 100).toFixed(2)} %` });
  expect(ratio).toBeLessThanOrEqual(0.03);
});

test('a 120-character title is clamped to 3 lines inside the frame', async () => {
  const title =
    'Lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua';
  expect(title).toHaveLength(120);
  const { png } = await renderCard({
    label: 'CASE STUDY · WEB APP',
    title,
    subtitle: 'Subtitle',
    badges: [],
  });
  const img = PNG.sync.read(png);
  expect([img.width, img.height]).toEqual([1200, 630]);
  // Title text is --text (#F2F0EB). No bright pixel in the right margin (x ≥ 1130), and the title
  // occupies at most 3 lines of 92 × 0.95 px.
  const bright = (x: number, y: number) => {
    const i = (y * img.width + x) * 4;
    return (img.data[i] ?? 0) > 200 && (img.data[i + 1] ?? 0) > 200 && (img.data[i + 2] ?? 0) > 200;
  };
  for (let y = 0; y < img.height; y++)
    for (let x = 1130; x < img.width; x++) expect(bright(x, y), `${x},${y}`).toBe(false);
  const rows = [...Array(img.height).keys()].filter((y) =>
    [...Array(1056).keys()].some((x) => bright(72 + x, y)),
  );
  // Between the top row (name, y < 130) and the domain pill (y > 510).
  const titleRows = rows.filter((y) => y > 130 && y < 510);
  const spread = (titleRows.at(-1) ?? 0) - (titleRows[0] ?? 0);
  // 3 lines = 262 px of line boxes; a 4th line would add another 87 px.
  expect(spread).toBeGreaterThan(2 * 92 * 0.95);
  expect(spread).toBeLessThanOrEqual(3 * 92 * 0.95 + 20);
});
