import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';

@Component({
  selector: 'pf-footer',
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  protected readonly profile = PROFILE;
  protected readonly site = SITE;
  /** Re-evaluated in the browser on hydration, so the year never goes stale. */
  protected readonly year = new Date().getFullYear();
  private readonly doc = inject(DOCUMENT);

  /** Smooth scroll to top (instant under reduced motion), focus moves to the skip-link target. */
  protected backToTop(e: Event): void {
    e.preventDefault();
    const win = this.doc.defaultView;
    const reduce = win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;
    win?.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    this.doc.getElementById('main')?.focus({ preventScroll: true });
  }
}
