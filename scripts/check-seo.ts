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
// Share images (og:image / twitter:image, 1200×630) are generated in Week 3 (FR-49); listed, not yet enforced.
const pending = pages.filter((p) => !/<meta property="og:image"/.test(p.html)).map((p) => p.route);
if (pending.length)
  console.log(`pending (Week 3, FR-49): og:image/twitter:image on ${pending.join(', ')}`);
for (const e of errors) console.error(`✗ ${e}`);
console.log(`check:seo: ${pages.length} pages, ${errors.length} errors`);
if (errors.length) process.exit(1);
