// Pure helpers shared by the build/check scripts (unit-tested in lib.spec.ts).
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

export const DIST = 'dist/portfolio/browser';

/** Initial JS: <script src> and <link rel="modulepreload"> in a prerendered page. */
export function initialScripts(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]+\.js)"/g)) if (m[1]) out.add(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*rel="modulepreload"[^>]*href="([^"]+\.js)"/g))
    if (m[1]) out.add(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*href="([^"]+\.js)"[^>]*rel="modulepreload"/g))
    if (m[1]) out.add(m[1]);
  return [...out];
}

export function gzipSize(buf: Buffer | string): number {
  return gzipSync(buf, { level: 9 }).length;
}

/** Route for a prerendered file path relative to dist ("privacy/index.html" → "/privacy"). */
export function routeOf(file: string): string {
  const r = file
    .replace(/\\/g, '/')
    .replace(/(^|\/)index\.html$/, '')
    .replace(/\.html$/, '');
  return `/${r}`.replace(/\/$/, '') || '/';
}

/** The content files a route is built from (its sitemap `lastmod` is their latest git date). */
export function routeSources(route: string): string[] {
  const m = /^\/(work|notes)(?:\/([\w-]+))?$/.exec(route);
  const dir = m?.[1] === 'work' ? 'content/projects' : 'content/notes';
  if (m?.[2]) return [`${dir}/${m[2]}.md`];
  if (m) return [dir];
  return ['content/owner.yml', 'src/content/profile.ts'];
}

/** `lastmod`: an ISO date per route (YYYY-MM-DD). Routes without one are listed without it. */
export function sitemap(
  origin: string,
  routes: string[],
  lastmod: Record<string, string> = {},
): string {
  const urls = routes
    .map((r) => {
      const mod = lastmod[r] ? `<lastmod>${lastmod[r]}</lastmod>` : '';
      return `  <url><loc>${origin}${r === '/' ? '/' : r}</loc>${mod}</url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export interface SeoPage {
  route: string;
  html: string;
}

/** SEO rules (CLAUDE.md §9.9) for what exists so far. Returns human-readable errors. */
export function seoErrors(
  pages: SeoPage[],
  opts: { sitemapXml: string | null; robots: string | null },
): string[] {
  const errors: string[] = [];
  const titles = new Map<string, string>();
  const descs = new Map<string, string>();
  const attr = (html: string, re: RegExp) => html.match(re)?.[1]?.trim() ?? '';
  for (const { route, html } of pages) {
    const e = (msg: string) => errors.push(`${route}: ${msg}`);
    const h1s = html.match(/<h1\b/g)?.length ?? 0;
    if (h1s !== 1) e(`expected exactly one <h1>, found ${h1s}`);
    if (!/<html[^>]*\blang="en"/.test(html)) e('missing lang="en"');
    const title = attr(html, /<title>([^<]*)<\/title>/);
    if (!title) e('missing <title>');
    else if (titles.has(title)) e(`duplicate title (also ${titles.get(title)})`);
    else titles.set(title, route);
    const desc = attr(html, /<meta name="description" content="([^"]*)"/);
    if (!desc) e('missing meta description');
    else if (descs.has(desc)) e(`duplicate description (also ${descs.get(desc)})`);
    else descs.set(desc, route);
    if (!/<link rel="canonical" href="https:\/\/[^"]+"/.test(html)) e('missing canonical');
    for (const p of ['og:title', 'og:description', 'og:url', 'og:type'])
      if (!new RegExp(`<meta property="${p}" content="[^"]+"`).test(html)) e(`missing ${p}`);
    if (!/<meta name="twitter:card" content="[^"]+"/.test(html)) e('missing twitter:card');
    const ld = [
      ...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
    ].map((m) => {
      try {
        return JSON.parse(m[1] ?? '') as { '@type'?: string };
      } catch {
        e('invalid JSON-LD');
        return {};
      }
    });
    if (route === '/') {
      for (const t of ['Person', 'WebSite'])
        if (!ld.some((d) => d['@type'] === t)) e(`missing ${t} JSON-LD`);
    }
    const indexable = !/<meta name="robots" content="noindex"/.test(html);
    if (
      indexable &&
      opts.sitemapXml !== null &&
      !opts.sitemapXml.includes(`${route === '/' ? '/' : route}</loc>`)
    )
      e('not listed in sitemap.xml');
  }
  if (opts.sitemapXml === null) errors.push('sitemap.xml missing');
  if (opts.robots === null) errors.push('robots.txt missing');
  else if (!/Sitemap:\s*https:\/\//.test(opts.robots))
    errors.push('robots.txt has no Sitemap line');
  return errors;
}

/** sha256 CSP source for an inline script body. */
export function cspHash(body: string): string {
  return `'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`;
}

export function inlineScripts(html: string): string[] {
  return [
    ...html.matchAll(
      /<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>([\s\S]*?)<\/script>/g,
    ),
  ]
    .map((m) => m[1] ?? '')
    .filter((s) => s.trim().length > 0);
}

/** Rule 6: a production build must not ship placeholder testimonials. Returns the offenders' names. */
export function placeholderTestimonials(
  list: readonly { name: string; source: string }[],
): string[] {
  return list.filter((t) => t.source === 'placeholder').map((t) => t.name);
}

/** Every prerendered page in a dist folder: `index.html` files and flattened `<route>.html` files. */
export function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return pageFiles(p);
    return f.endsWith('.html') && f !== 'index.csr.html' ? [p] : [];
  });
}

/**
 * Cloudflare Pages serves `x/index.html` at `/x/` and redirects `/x` there; it serves `x.html` at
 * `/x` and redirects `/x/` there. The canonical URLs have no trailing slash, so every page but the
 * root moves to `<route>.html` ("privacy/index.html" → "privacy.html"). Null: leave it.
 */
export function flatPath(rel: string): string | null {
  const r = rel.replace(/\\/g, '/');
  return r !== 'index.html' && r.endsWith('/index.html')
    ? r.replace(/\/index\.html$/, '.html')
    : null;
}

/** `_redirects` lines sending the trailing-slash form of each route to the canonical one. */
export function slashRedirects(routes: string[]): string {
  return routes
    .filter((r) => r !== '/')
    .map((r) => `${r}/ ${r} 301`)
    .join('\n');
}

/** CSP `media-src` plus an external video host (owner.yml `providers.videoHost`), if any. */
export function withMediaHost(headers: string, host?: string): string {
  return host
    ? headers.replace("media-src 'self'", `media-src 'self' ${new URL(host).origin}`)
    : headers;
}

/** RFC 9116 security.txt, valid for one year from `now`. */
export function securityTxt(origin: string, email: string, now: Date): string {
  const expires = new Date(now);
  expires.setUTCFullYear(expires.getUTCFullYear() + 1);
  return [
    `Contact: mailto:${email}`,
    `Expires: ${expires.toISOString().replace(/\.\d{3}Z$/, 'Z')}`,
    'Preferred-Languages: en',
    `Canonical: ${origin}/.well-known/security.txt`,
    '',
  ].join('\n');
}
