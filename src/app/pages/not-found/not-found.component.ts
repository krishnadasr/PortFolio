import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { SeoService } from '@core/seo.service';
import { AvatarComponent } from '../../avatar/avatar.component';

/** FR-23, Utility board: the avatar in its confused pose, served as the prerendered 404.html. */
@Component({
  selector: 'pf-not-found',
  imports: [AvatarComponent],
  template: `
    <article class="page page--center">
      <div class="page__avatar">
        <pf-avatar state="confused" [labelDark]="copy.avatarDark" [labelLight]="copy.avatarLight" />
      </div>
      <h1>{{ copy.title }}</h1>
      <p>{{ copy.text }}</p>
      <a class="btn-p page__cta" href="/">{{ copy.cta }}</a>
    </article>
  `,
  styleUrl: '../page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  protected readonly copy = PROFILE.notFound;

  constructor() {
    inject(SeoService).set({
      title: `Page not found — ${SITE.name}`,
      description: 'This page doesn’t exist. Head back to the home page.',
      path: '/404',
      noindex: true,
    });
  }
}
