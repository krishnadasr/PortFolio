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
import { WorkComponent } from '../../sections/work/work.component';
import { NotesComponent } from '../../sections/notes/notes.component';
import { ContactComponent } from '../../sections/contact/contact.component';
import { HAS_NOTES } from '@content/notes';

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
    WorkComponent,
    NotesComponent,
    ContactComponent,
  ],
  // Section order = the Home board. Below the fold each section is @defer'd with incremental hydration
  // (on by default in Angular 22). Hydrate-triggered blocks are still server-rendered into the
  // prerendered HTML (SEO, JS off: DECISIONS week-2 #8 holds); only their hydration waits. Sections
  // with click handlers hydrate on idle and are listed in `eager` below: a click that lands while
  // a block is hydrating can be dropped, and viewport hydration starts exactly when a visitor gets
  // there (DECISIONS week-3 #3). Passive sections hydrate on viewport. A placeholder only shows on a
  // client-side render, which this site never does (plain hrefs).
  // Work hydrates on viewport (week-4 DECISIONS #3): a click made before that is replayed, including
  // the case Angular 22.3 drops (replayStrandedEvents), and the saved Grid/List state is applied
  // to the toggle by the inline script in index.html before hydration.
  template: `
    <pf-hero />
    <!-- Not deferred: its off-screen pause must be wired from the first frame (cheap). -->
    <pf-marquee />
    @defer (on idle; hydrate on idle) {
      <pf-about />
    } @placeholder {
      <div class="pending"></div>
    }
    @defer (on viewport; hydrate on viewport) {
      <pf-how-i-work />
    } @placeholder {
      <div class="pending"></div>
    }
    @defer (on viewport; hydrate on viewport) {
      <pf-work />
    } @placeholder {
      <div class="pending"></div>
    }
    @defer (on idle; hydrate on idle) {
      <pf-recruiters class="only-d" />
    } @placeholder {
      <div class="pending only-d"></div>
    }
    @defer (on idle; hydrate on idle) {
      <pf-services />
    } @placeholder {
      <div class="pending"></div>
    }
    @if (hasTestimonials) {
      @defer (on viewport; hydrate on viewport) {
        <pf-kind-words />
      } @placeholder {
        <div class="pending"></div>
      }
    }
    @if (hasNotes) {
      @defer (on viewport; hydrate on viewport) {
        <pf-notes />
      } @placeholder {
        <div class="pending"></div>
      }
    }
    <!-- Contact hydrates on viewport; a click or submit made during hydration is replayed (Work's fix). -->
    @defer (on viewport; hydrate on viewport) {
      <pf-contact />
    } @placeholder {
      <div class="pending"></div>
    }
  `,
  styles: `
    .pending {
      min-height: 60vh;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  /**
   * Referenced eagerly so these @defer blocks get no lazy chunk. Angular can drop a click that lands
   * while a block is still hydrating (worst while its chunk downloads); with the code already loaded
   * and hydration on idle, it is done long before a visitor scrolls there (DECISIONS week-3 #3).
   */
  static readonly eager = [AboutComponent, RecruitersComponent, ServicesComponent];
  /** Kind words is absent from the DOM until a real testimonial exists (rule 6, FR-48). */
  protected readonly hasTestimonials = PROFILE.testimonials.length > 0;
  /** Notes likewise, until a published note exists (rule 6, FR-47). */
  protected readonly hasNotes = HAS_NOTES;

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
