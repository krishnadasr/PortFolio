import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { MotionService } from '@core/motion/motion.service';
import { CommandMenuService } from '@core/command-menu.service';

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
  private readonly router = inject(Router);
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  /** Project and note pages use the ProjectPage board's slim footer (+ "Back to top", FR-21). */
  protected readonly slim = computed(() => /^\/(work|notes)\/[^/?#]+/.test(this.url()));
  private readonly doc = inject(DOCUMENT);
  private readonly motion = inject(MotionService);
  /** The "⌘K" hint opens the menu too (FR-39). */
  protected readonly commandMenu = inject(CommandMenuService);

  /** Smooth scroll to top (Lenis or native; instant under reduced motion), focus moves to main. */
  protected backToTop(e: Event): void {
    e.preventDefault();
    this.motion.scrollTo(0);
    this.doc.getElementById('main')?.focus({ preventScroll: true });
  }
}
