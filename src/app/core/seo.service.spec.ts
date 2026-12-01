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
});
