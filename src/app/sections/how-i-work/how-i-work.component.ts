import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { stepLabel, stepProgress } from '@core/steps';
import { RevealDirective } from '@shared/directives/reveal.directive';

/** Rows whose top has crossed the viewport middle (1-based active step, at least 1). */
export function activeStep(rowTops: number[], middle: number): number {
  return Math.max(1, rowTops.filter((t) => t <= middle).length);
}

/**
 * How I work (FR-12, FR-41), desktop. Rows light up with CSS scroll-driven animations (no JS). Only
 * the "STEP n OF 5" text needs script (CSS cannot change text): a passive, rAF-throttled scroll
 * listener, progressive enhancement. Without `animation-timeline` support or under reduced motion
 * every row is lit, the bar is full and the label reads "5 STEPS".
 */
@Component({
  selector: 'pf-how-i-work',
  imports: [RevealDirective],
  templateUrl: './how-i-work.component.html',
  styleUrl: './how-i-work.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowIWorkComponent {
  protected readonly copy = PROFILE.howIWork;
  protected readonly steps = PROFILE.steps;
  /** 0 = static fallback. */
  protected readonly active = signal(0);
  protected readonly label = computed(() =>
    this.active()
      ? stepLabel(this.active(), this.steps.length, this.copy.hint)
      : this.copy.fallback,
  );
  /** Exposed for tests and assistive tech (the bar itself is decorative). */
  protected readonly progress = computed(() => stepProgress(this.active(), this.steps.length));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const win = host.ownerDocument.defaultView;
      if (!win?.CSS?.supports?.('animation-timeline: view()')) return;
      const reduce = win.matchMedia('(prefers-reduced-motion: reduce)');
      const rows = [...host.querySelectorAll<HTMLElement>('.hiw__row')];
      let queued = false;
      const update = () => {
        queued = false;
        this.active.set(
          reduce.matches
            ? 0
            : activeStep(
                rows.map((r) => r.getBoundingClientRect().top),
                win.innerHeight / 2,
              ),
        );
      };
      const onScroll = () => {
        if (!queued) {
          queued = true;
          win.requestAnimationFrame(update);
        }
      };
      win.addEventListener('scroll', onScroll, { passive: true });
      win.addEventListener('resize', onScroll, { passive: true });
      reduce.addEventListener('change', onScroll);
      update();
      destroyRef.onDestroy(() => {
        win.removeEventListener('scroll', onScroll);
        win.removeEventListener('resize', onScroll);
        reduce.removeEventListener('change', onScroll);
      });
    });
  }
}
