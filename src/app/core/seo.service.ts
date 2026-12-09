import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { OG_SIZE, ogPath } from '@content/og';
import { SITE } from '@content/site.config';
import type { SiteConfig } from '@content/types';

export interface PageSeo {
  title: string;
  description: string;
  path: string;
  jsonLd?: object[];
  noindex?: boolean;
  /** RSS feed path, advertised as <link rel="alternate"> (notes pages). */
  feed?: string;
}

/** Search-engine ownership meta tags (owner.yml `verification`); only the ones that are set. */
export function verificationTags(
  v: SiteConfig['verification'],
): { name: string; content: string }[] {
  return [
    { name: 'google-site-verification', content: v?.google ?? '' },
    { name: 'msvalidate.01', content: v?.bing ?? '' },
  ].filter((t) => t.content);
}

export function absoluteUrl(path: string): string {
  return `https://${SITE.domain}${path.startsWith('/') ? path : `/${path}`}`;
}

/** Title, description, canonical, Open Graph, Twitter and JSON-LD for prerendered pages. */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly doc = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  set(page: PageSeo): void {
    const url = absoluteUrl(page.path);
    const image = absoluteUrl(ogPath(page.path));
    this.title.setTitle(page.title);
    const tags: Record<string, string> = {
      description: page.description,
      'og:title': page.title,
      'og:description': page.description,
      'og:type': 'website',
      'og:url': url,
      'og:site_name': SITE.name,
      'og:image': image,
      'og:image:width': String(OG_SIZE.width),
      'og:image:height': String(OG_SIZE.height),
      'twitter:card': 'summary_large_image',
      'twitter:image': image,
      'twitter:title': page.title,
      'twitter:description': page.description,
    };
    for (const [key, content] of Object.entries(tags)) {
      const attr = key.startsWith('og:') ? 'property' : 'name';
      this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
    }
    for (const t of verificationTags(SITE.verification)) this.meta.updateTag(t, `name="${t.name}"`);
    if (page.noindex) this.meta.updateTag({ name: 'robots', content: 'noindex' });
    else this.meta.removeTag('name="robots"');
    this.link('canonical', url);
    this.doc.head.querySelector('link[rel="alternate"][type="application/rss+xml"]')?.remove();
    if (page.feed) {
      const l = this.doc.createElement('link');
      l.rel = 'alternate';
      l.type = 'application/rss+xml';
      l.title = `Notes — ${SITE.name}`;
      l.href = absoluteUrl(page.feed);
      this.doc.head.appendChild(l);
    }
    this.doc.head.querySelectorAll('script[data-seo]').forEach((s) => s.remove());
    for (const data of page.jsonLd ?? []) {
      const s = this.doc.createElement('script');
      s.type = 'application/ld+json';
      s.setAttribute('data-seo', '');
      s.textContent = JSON.stringify(data);
      this.doc.head.appendChild(s);
    }
  }

  private link(rel: string, href: string): void {
    let el = this.doc.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!el) {
      el = this.doc.createElement('link');
      el.rel = rel;
      this.doc.head.appendChild(el);
    }
    el.href = href;
  }
}
