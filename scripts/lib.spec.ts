import { describe, expect, it } from 'vitest';
import {
  placeholderTestimonials,
  cspHash,
  gzipSize,
  initialScripts,
  inlineScripts,
  routeOf,
  seoErrors,
  sitemap,
} from './lib';

const page = (extra = '') =>
  `<html lang="en"><head><title>T${extra}</title><meta name="description" content="D${extra}">` +
  `<link rel="canonical" href="https://example.com/"><meta property="og:title" content="t">` +
  `<meta property="og:description" content="d"><meta property="og:url" content="u"><meta property="og:type" content="website">` +
  `<meta name="twitter:card" content="summary_large_image"></head><body><h1>x</h1></body></html>`;
const ld =
  '<script type="application/ld+json">{"@type":"Person"}</script><script type="application/ld+json">{"@type":"WebSite"}</script>';

describe('initialScripts', () => {
  it('collects scripts and modulepreloads once', () => {
    const html =
      '<script src="main.js" type="module"></script><link rel="modulepreload" href="chunk-a.js"><link href="chunk-b.js" rel="modulepreload"><link rel="modulepreload" href="main.js">';
    expect(initialScripts(html)).toEqual(['main.js', 'chunk-a.js', 'chunk-b.js']);
  });
});

describe('gzipSize / cspHash / inlineScripts', () => {
  it('measures gzip size', () => {
    expect(gzipSize('a'.repeat(10000))).toBeLessThan(100);
  });
  it('hashes inline scripts (not external, not JSON)', () => {
    const html =
      '<script>a()</script><script src="x.js"></script><script type="application/json">{}</script><script type="application/ld+json">{}</script><script> </script>';
    expect(inlineScripts(html)).toEqual(['a()']);
    expect(cspHash('a()')).toMatch(/^'sha256-[A-Za-z0-9+/]+=*'$/);
  });
});

describe('routeOf / sitemap', () => {
  it('maps files to routes', () => {
    expect(routeOf('index.html')).toBe('/');
    expect(routeOf('privacy/index.html')).toBe('/privacy');
    expect(routeOf('work\\a\\index.html')).toBe('/work/a');
    expect(routeOf('404.html')).toBe('/404');
  });
  it('lists every route', () => {
    const xml = sitemap('https://example.com', ['/', '/privacy']);
    expect(xml).toContain('<loc>https://example.com/</loc>');
    expect(xml).toContain('<loc>https://example.com/privacy</loc>');
  });
});

describe('seoErrors', () => {
  const sm = sitemap('https://example.com', ['/', '/privacy']);
  const robots = 'User-agent: *\nSitemap: https://example.com/sitemap.xml';
  it('passes a valid site', () => {
    const pages = [
      { route: '/', html: page('1').replace('</head>', `${ld}</head>`) },
      { route: '/privacy', html: page('2') },
    ];
    expect(seoErrors(pages, { sitemapXml: sm, robots })).toEqual([]);
  });
  it('reports every broken rule', () => {
    const bad =
      '<html><head><script type="application/ld+json">{oops</script></head><body><h1>a</h1><h1>b</h1></body></html>';
    const errs = seoErrors(
      [
        { route: '/', html: bad },
        { route: '/a', html: page('x') },
        { route: '/b', html: page('x') },
      ],
      { sitemapXml: sm, robots: 'User-agent: *' },
    );
    for (const msg of [
      'exactly one <h1>',
      'lang="en"',
      'missing <title>',
      'meta description',
      'canonical',
      'og:title',
      'twitter:card',
      'invalid JSON-LD',
      'Person JSON-LD',
      'duplicate title',
      'duplicate description',
      'not listed in sitemap',
      'no Sitemap line',
    ])
      expect(errs.join('\n')).toContain(msg);
  });
  it('requires sitemap and robots', () => {
    expect(seoErrors([], { sitemapXml: null, robots: null })).toEqual([
      'sitemap.xml missing',
      'robots.txt missing',
    ]);
  });
  it('skips noindex pages for the sitemap', () => {
    const html = page('n').replace('</head>', '<meta name="robots" content="noindex"></head>');
    expect(seoErrors([{ route: '/404', html }], { sitemapXml: sm, robots })).toEqual([]);
  });
});

describe('placeholderTestimonials', () => {
  it('lists testimonials marked as placeholder', () => {
    expect(placeholderTestimonials([])).toEqual([]);
    expect(
      placeholderTestimonials([
        { name: 'Real', source: 'real' },
        { name: '[Client]', source: 'placeholder' },
      ]),
    ).toEqual(['[Client]']);
  });
});
