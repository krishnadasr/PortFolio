import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { MotionService } from '@core/motion/motion.service';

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
  private readonly motion = inject(MotionService);

  /** Smooth scroll to top (Lenis or native; instant under reduced motion), focus moves to main. */
  protected backToTop(e: Event): void {
    e.preventDefault();
    this.motion.scrollTo(0);
    this.doc.getElementById('main')?.focus({ preventScroll: true });
  }
}
