import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  cspHash,
  flatPath,
  inlineScripts,
  securityTxt,
  slashRedirects,
  withMediaHost,
} from './lib';

// week-5 Task 3: public/_headers and public/_redirects for Cloudflare Pages.
const raw = readFileSync('public/_headers', 'utf8');

/** `_headers` → [{ path, headers }] (indented `Name: value` lines under a path line). */
function parse(text: string): { path: string; headers: Record<string, string> }[] {
  const rules: { path: string; headers: Record<string, string> }[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) rules.push({ path: line.trim(), headers: {} });
    else {
      const m = /^\s+([\w-]+):\s*(.+)$/.exec(line);
      const rule = rules.at(-1);
      if (!m || !rule) throw new Error(`bad _headers line: ${line}`);
      rule.headers[m[1] as string] = m[2] as string;
    }
  }
  return rules;
}
const rules = parse(raw);
const all = rules.find((r) => r.path === '/*')?.headers ?? {};
const csp = Object.fromEntries(
  (all['Content-Security-Policy'] ?? '').split(';').map((d) => {
    const [k = '', ...v] = d.trim().split(/\s+/);
    return [k, v];
  }),
);
/** Pages path matching: `*` matches anything (including `/`). */
const matches = (pattern: string, path: string) =>
  new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(path);

describe('_headers', () => {
  it('CSP has every directive, no unsafe-inline for scripts', () => {
    expect(csp['default-src']).toEqual(["'self'"]);
    expect(csp['script-src']).not.toContain("'unsafe-inline'");
    expect(csp['script-src']?.slice(0, 1)).toEqual(["'self'"]);
    expect(csp['script-src']).toEqual(
      expect.arrayContaining([
        'https://static.cloudflareinsights.com',
        'https://challenges.cloudflare.com',
      ]),
    );
    expect(csp['connect-src']).toEqual(["'self'", 'https://cloudflareinsights.com']);
    expect(csp['frame-src']).toEqual(['https://challenges.cloudflare.com']);
    expect(csp['img-src']).toEqual(["'self'", 'data:']);
    expect(csp['media-src']).toEqual(["'self'"]);
    expect(csp['style-src']).toEqual(["'self'", "'unsafe-inline'"]);
    expect(csp['font-src']).toEqual(["'self'"]);
    expect(csp['base-uri']).toEqual(["'self'"]);
    expect(csp['form-action']).toEqual(["'self'"]);
    expect(csp['frame-ancestors']).toEqual(["'none'"]);
    expect(csp['object-src']).toEqual(["'none'"]);
    expect(csp).toHaveProperty('upgrade-insecure-requests');
  });

  it('allows the theme script by hash (src/index.html, as the build ships it)', () => {
    const [theme] = inlineScripts(readFileSync('src/index.html', 'utf8'));
    expect(theme).toContain("setAttribute('data-theme'");
    expect(csp['script-src']).toContain(cspHash(theme ?? ''));
  });

  it('only Turnstile and the Web Analytics beacon are external; the event endpoint is self', () => {
    const external = new Set(
      Object.values(csp)
        .flat()
        .filter((s) => /^https?:/.test(s))
        .map((s) => new URL(s).host),
    );
    expect([...external].sort()).toEqual([
      'challenges.cloudflare.com',
      'cloudflareinsights.com',
      'static.cloudflareinsights.com',
    ]);
    expect(csp['connect-src']).toContain("'self'"); // POST /api/event, /api/contact
  });

  it('security headers on every path', () => {
    expect(all['Strict-Transport-Security']).toBe('max-age=31536000; includeSubDomains');
    expect(all['X-Content-Type-Options']).toBe('nosniff');
    expect(all['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(all['Cross-Origin-Opener-Policy']).toBe('same-origin');
    for (const f of ['camera', 'microphone', 'geolocation', 'payment', 'usb'])
      expect(all['Permissions-Policy']).toContain(`${f}=()`);
  });

  it('caching: one Cache-Control rule per path, with the planned lifetimes', () => {
    const cache = (path: string) =>
      rules
        .filter((r) => r.headers['Cache-Control'] && matches(r.path, path))
        .map((r) => r.headers['Cache-Control']);
    const forever = 'public, max-age=31536000, immutable';
    const month = 'public, max-age=2592000';
    const fresh = 'public, max-age=0, must-revalidate';
    const want: Record<string, string> = {
      '/main-5BNGHC6F.js': forever,
      '/chunk-BH7V7HDx.js': forever,
      '/styles-BY63O6HT.css': forever,
      '/fonts/geist.woff2': forever,
      '/media/shop/peek.webm': month,
      '/og/work/shop.png': month,
      '/': fresh,
      '/privacy': fresh,
      '/work': fresh,
      '/work/project-name': fresh,
      '/notes': fresh,
      '/notes/a-post': fresh,
      '/notes/rss.xml': fresh,
      '/404.html': fresh,
    };
    for (const [path, value] of Object.entries(want)) expect(cache(path), path).toEqual([value]);
  });

  it('the video host from owner.yml joins media-src only', () => {
    expect(withMediaHost(raw, undefined)).toBe(raw);
    const out = withMediaHost(raw, 'https://videos.example.net/some/path');
    expect(out).toContain("media-src 'self' https://videos.example.net;");
    expect(out.replace(' https://videos.example.net', '')).toBe(raw);
  });
});

describe('_redirects', () => {
  const lines = (t: string) =>
    t.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  const valid = (l: string) =>
    /^\/\S*\s+(\/\S*|https:\/\/\S+)\s+(200|301|302|303|307|308)$/.test(l.trim());

  it('every line is source, destination, status', () => {
    const own = lines(readFileSync('public/_redirects', 'utf8'));
    expect(own).toContain('/index.html / 301');
    for (const l of own) expect(valid(l), l).toBe(true);
    for (const l of lines(slashRedirects(['/', '/privacy', '/work/a'])))
      expect(valid(l), l).toBe(true);
  });

  it('slash forms go to the canonical route; the root is left alone', () => {
    expect(slashRedirects(['/', '/privacy', '/work/a'])).toBe(
      '/privacy/ /privacy 301\n/work/a/ /work/a 301',
    );
  });

  it('flat pages: route/index.html → route.html', () => {
    expect(flatPath('index.html')).toBeNull();
    expect(flatPath('privacy/index.html')).toBe('privacy.html');
    expect(flatPath('work\\a\\index.html')).toBe('work/a.html');
    expect(flatPath('og/home.png')).toBeNull();
  });
});

describe('security.txt', () => {
  it('contact, expiry one year out, canonical', () => {
    expect(securityTxt('https://me.dev', 'hi@me.dev', new Date('2026-12-09T10:00:00.123Z'))).toBe(
      'Contact: mailto:hi@me.dev\nExpires: 2027-12-09T10:00:00Z\nPreferred-Languages: en\nCanonical: https://me.dev/.well-known/security.txt\n',
    );
  });
});
