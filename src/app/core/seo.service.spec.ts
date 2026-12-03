import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/core';
import { SITE } from '@content/site.config';
import { SeoService, absoluteUrl } from './seo.service';

describe('SeoService', () => {
  it('builds absolute urls on the configured domain', () => {
    expect(absoluteUrl('/privacy')).toBe(`https://${SITE.domain}/privacy`);
    expect(absoluteUrl('privacy')).toBe(`https://${SITE.domain}/privacy`);
  });

  it('writes title, meta, canonical and JSON-LD, replacing previous values', () => {
    const doc = TestBed.inject(DOCUMENT);
    const seo = TestBed.inject(SeoService);
    seo.set({
      title: 'A',
      description: 'Da',
      path: '/',
      jsonLd: [{ '@type': 'Person' }],
      noindex: true,
    });
    seo.set({ title: 'B', description: 'Db', path: '/x', jsonLd: [{ '@type': 'WebSite' }] });
    expect(doc.title).toBe('B');
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('Db');
    expect(doc.querySelector('meta[property="og:url"]')?.getAttribute('content')).toBe(
      absoluteUrl('/x'),
    );
    expect(doc.querySelector('meta[name="robots"]')).toBeNull();
    expect(doc.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    const ld = doc.querySelectorAll('script[data-seo]');
    expect(ld).toHaveLength(1);
    expect(ld[0]?.textContent).toContain('WebSite');
  });

  it('advertises an RSS feed only on pages that pass one', () => {
    const doc = TestBed.inject(DOCUMENT);
    const seo = TestBed.inject(SeoService);
    const feed = () => doc.querySelectorAll('link[rel="alternate"][type="application/rss+xml"]');
    seo.set({ title: 'N', description: 'D', path: '/notes', feed: '/notes/rss.xml' });
    seo.set({ title: 'N', description: 'D', path: '/notes', feed: '/notes/rss.xml' });
    expect(feed()).toHaveLength(1);
    expect(feed()[0]?.getAttribute('href')).toBe(absoluteUrl('/notes/rss.xml'));
    seo.set({ title: 'H', description: 'D', path: '/' });
    expect(feed()).toHaveLength(0);
  });
});
