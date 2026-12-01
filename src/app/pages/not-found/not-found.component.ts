import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { SITE } from '@content/site.config';
import { SeoService } from '@core/seo.service';

/** FR-23 stub; the full page (Utility board, avatar confused pose) ships in Week 4. */
@Component({
  selector: 'pf-not-found',
  template: `
    <article class="page page--center">
      <h1>404</h1>
      <p>This page doesn’t exist. Let’s get you back.</p>
      <a class="btn-p page__cta" href="/">Back to home</a>
    </article>
  `,
  styleUrl: '../page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  constructor() {
    inject(SeoService).set({
      title: `Page not found — ${SITE.name}`,
      description: 'This page doesn’t exist. Head back to the home page.',
      path: '/404',
      noindex: true,
    });
  }
}
