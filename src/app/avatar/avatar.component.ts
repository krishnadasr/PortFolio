import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { ScrollStateService } from '@core/scroll-state.service';
import type { Theme } from '@core/theme.service';
import { AvatarMoodService } from './avatar-mood.service';
import { lookSide } from './look';

/** `confused`: the 404 pose (head tilt), static. */
export type AvatarState = 'idle' | 'smile' | 'confused';

/** No pointer movement for this long, and the head turns toward the active section. */
export const LOOK_IDLE_MS = 2000;

/**
 * The owner's cartoon (owner decision 2026-12-10, replacing the code-drawn board avatar of 2026-12-01)
 * on the board's amber halo. Same API (`state`, `theme`, label) so the pages didn't change.
 * Behaviours are transforms on the image, browser-only, start after idle and stay off under reduced
 * motion: a small lift while a "Hire me" CTA is hovered or focused (FR-43), the head turns toward
 * the active section when the pointer rests, the 404 tilt, and the float loop (CSS).
 */
@Component({
  selector: 'pf-avatar',
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-theme]': 'theme()',
    '[attr.data-state]': 'expression()',
    '[attr.data-look]': 'look()',
  },
})
export class AvatarComponent {
  readonly state = input<AvatarState>('idle');
  /** Force a theme; null follows the page theme (CSS, so prerendered HTML is right for both). */
  readonly theme = input<Theme | null>(null);
  readonly label = input.required<string>();

  private readonly mood = inject(AvatarMoodService);
  /** The CTAs' smile applies unless a page asked for a pose. */
  protected readonly expression = computed<AvatarState>(() =>
    this.state() === 'idle' && this.mood.smile() ? 'smile' : this.state(),
  );
  protected readonly look = signal<-1 | 0 | 1>(0);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);
  private readonly scroll = inject(ScrollStateService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly resting = signal(true);
  /** Behaviours started (browser, motion allowed, after idle). */
  private readonly live = signal(false);

  constructor() {
    afterNextRender(() => {
      const win = this.doc.defaultView;
      if (!win || this.state() === 'confused') return;
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const start = () => this.start(win);
      if ('requestIdleCallback' in win) win.requestIdleCallback(start);
      else setTimeout(start, 1);
    });
    // Head turn: only while the pointer rests (or on touch, where it never moves).
    effect(() => {
      const id = this.scroll.active();
      if (!this.live() || !this.resting() || !id) return this.look.set(0);
      const heading = this.doc.getElementById(id)?.querySelector('h1, h2');
      const img = this.host.querySelector('img');
      if (!heading || !img) return this.look.set(0);
      const h = heading.getBoundingClientRect();
      const a = img.getBoundingClientRect();
      this.look.set(lookSide(h.left + h.width / 2, a.left + a.width / 2));
    });
  }

  private start(win: Window): void {
    let restTimer = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      this.resting.set(false);
      win.clearTimeout(restTimer);
      restTimer = win.setTimeout(() => this.resting.set(true), LOOK_IDLE_MS);
    };
    if (win.matchMedia('(pointer: fine)').matches)
      win.addEventListener('pointermove', onMove, { passive: true });
    this.live.set(true);
    this.destroyRef.onDestroy(() => {
      win.removeEventListener('pointermove', onMove);
      win.clearTimeout(restTimer);
    });
  }
}
