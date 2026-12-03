import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { privacySections } from '@content/privacy';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { SeoService } from '@core/seo.service';

/** FR-22, Utility board: a ~640 px reading column; the text follows SITE.services. */
@Component({
  selector: 'pf-privacy',
  template: `
    <article class="page">
      <span class="page__meta">{{ copy.updated }}</span>
      <h1 class="page__title">{{ copy.title }}</h1>
      @for (s of sections; track s.heading) {
        <h2>{{ s.heading }}</h2>
        <p>{{ s.text }}</p>
      }
    </article>
  `,
  styleUrl: '../page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyComponent {
  protected readonly copy = PROFILE.privacy;
  protected readonly sections = privacySections(PROFILE.privacy, SITE);

  constructor() {
    inject(SeoService).set({
      title: `Privacy policy — ${SITE.name}`,
      description: 'What this site collects, why, and how to reach me about it.',
      path: '/privacy',
    });
  }
}
