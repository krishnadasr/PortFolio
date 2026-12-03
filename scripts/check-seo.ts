// Parses every prerendered HTML file for the SEO rules in CLAUDE.md §9.9.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { DIST, routeOf, seoErrors } from './lib';

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return f === 'index.html' ? [p] : [];
  });
}

const read = (f: string) =>
  existsSync(join(DIST, f)) ? readFileSync(join(DIST, f), 'utf8') : null;
const pages = htmlFiles(DIST).map((f) => ({
  route: routeOf(relative(DIST, f)),
  html: readFileSync(f, 'utf8'),
}));
const errors = seoErrors(pages, { sitemapXml: read('sitemap.xml'), robots: read('robots.txt') });
// Share images (FR-49): og:image and twitter:image on every page, a 1200×630 PNG that exists in dist.
for (const p of pages) {
  const og = /<meta property="og:image" content="([^"]+)"/.exec(p.html)?.[1];
  const tw = /<meta name="twitter:image" content="([^"]+)"/.exec(p.html)?.[1];
  if (!og || !tw) {
    errors.push(`${p.route}: og:image and twitter:image are required`);
    continue;
  }
  if (og !== tw) errors.push(`${p.route}: og:image and twitter:image differ`);
  const file = join(DIST, new URL(og).pathname);
  if (!existsSync(file)) {
    errors.push(`${p.route}: share image ${new URL(og).pathname} is missing`);
    continue;
  }
  const png = readFileSync(file);
  const [w, h] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  if (w !== 1200 || h !== 630) errors.push(`${p.route}: share image is ${w}×${h}, not 1200×630`);
}
for (const e of errors) console.error(`✗ ${e}`);
console.log(`check:seo: ${pages.length} pages, ${errors.length} errors`);
if (errors.length) process.exit(1);
