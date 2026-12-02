// After prerender: Cloudflare Pages 404.html, sitemap.xml, robots.txt, CSP hash check.
import { copyFileSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { SITE } from '../src/content/site.config';
import { PROFILE } from '../src/content/profile';
import { DIST, cspHash, inlineScripts, placeholderTestimonials, routeOf, sitemap } from './lib';

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return f === 'index.html' ? [p] : [];
  });
}

// Rule 6 (FR-48): the production build never ships placeholder testimonials.
const fake = placeholderTestimonials(PROFILE.testimonials);
if (fake.length) {
  console.error(`Placeholder testimonials in a production build: ${fake.join(', ')}`);
  process.exit(1);
}

const origin = `https://${SITE.domain}`;
copyFileSync(join(DIST, '404', 'index.html'), join(DIST, '404.html'));
const routes = htmlFiles(DIST)
  .filter((f) => !readFileSync(f, 'utf8').includes('<meta name="robots" content="noindex"'))
  .map((f) => routeOf(relative(DIST, f)))
  .sort();
writeFileSync(join(DIST, 'sitemap.xml'), sitemap(origin, routes));
writeFileSync(
  join(DIST, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
);

// The CSP in public/_headers must allow the inline theme script by hash.
const headers = readFileSync('public/_headers', 'utf8');
for (const body of inlineScripts(readFileSync(join(DIST, 'index.html'), 'utf8'))) {
  const hash = cspHash(body);
  if (!headers.includes(hash)) {
    console.error(`public/_headers is missing ${hash} for an inline script. Update script-src.`);
    process.exit(1);
  }
}
console.log(`postbuild: 404.html, sitemap.xml (${routes.length} routes), robots.txt, CSP hash ok`);
