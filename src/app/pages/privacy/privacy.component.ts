import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SITE } from '@content/site.config';
import { SeoService } from '@core/seo.service';

/** FR-22 stub; the full page (Utility board) ships in Week 4. */
@Component({
  selector: 'pf-privacy',
  template: `
    <article class="page">
      <span class="label">Last updated: [DATE]</span>
      <h1>Privacy policy</h1>
      <p>[PLACEHOLDER] The full privacy page arrives in Week 4.</p>
    </article>
  `,
  styleUrl: '../page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacyComponent {
  constructor() {
    inject(SeoService).set({
      title: `Privacy policy — ${SITE.name}`,
      description: 'What this site collects, why, and how to reach me about it.',
      path: '/privacy',
    });
  }
}
