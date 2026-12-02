import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { SeoService, absoluteUrl } from '@core/seo.service';
import { HeroComponent } from '../../sections/hero/hero.component';
import { MarqueeComponent } from '../../sections/marquee/marquee.component';
import { AboutComponent } from '../../sections/about/about.component';
import { HowIWorkComponent } from '../../sections/how-i-work/how-i-work.component';
import { RecruitersComponent } from '../../sections/recruiters/recruiters.component';
import { ServicesComponent } from '../../sections/services/services.component';
import { KindWordsComponent } from '../../sections/kind-words/kind-words.component';

/** Section ids that later weeks fill in; empty anchors keep nav, scroll-spy and CTAs working now. */
export const PENDING_SECTIONS = { work: 'work', notes: 'notes', contact: 'contact' } as const;

@Component({
  selector: 'pf-home',
  imports: [
    HeroComponent,
    MarqueeComponent,
    AboutComponent,
    HowIWorkComponent,
    RecruitersComponent,
    ServicesComponent,
    KindWordsComponent,
  ],
  // Section order = the Home board. Not @defer'd: the prerendered HTML must hold every section's
  // content (SEO, JS off) and the reveal directive needs them hydrated (DECISIONS week-2).
  template: `
    <pf-hero />
    <pf-marquee />
    <pf-about />
    <pf-how-i-work />
    <div class="pending" [id]="pending.work" tabindex="-1"></div>
    <pf-recruiters class="only-d" />
    <pf-services />
    @if (hasTestimonials) {
      <pf-kind-words />
    }
    <div class="pending" [id]="pending.notes" tabindex="-1"></div>
    <div class="pending" [id]="pending.contact" tabindex="-1"></div>
  `,
  styles: `
    .pending {
      min-height: 60vh;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  protected readonly pending = PENDING_SECTIONS;
  /** Kind words is absent from the DOM until a real testimonial exists (rule 6, FR-48). */
  protected readonly hasTestimonials = PROFILE.testimonials.length > 0;

  constructor() {
    inject(SeoService).set({
      title: `${SITE.name} — Web developer`,
      description: 'Web developer building fast, revenue-ready websites and web apps that earn.',
      path: '/',
      jsonLd: [
        {
          '@context': 'https://schema.org',
          '@type': 'Person',
          name: SITE.name,
          jobTitle: 'Web developer',
          url: absoluteUrl('/'),
          sameAs: [SITE.githubUrl, SITE.linkedinUrl],
          knowsAbout: PROFILE.skills.flatMap((s) => s.items),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: SITE.name,
          url: absoluteUrl('/'),
        },
      ],
    });
  }
}
