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
import { AVATAR, MOUTH } from './avatar.config';
import { AvatarMoodService } from './avatar-mood.service';
import { lerp, lookSide, pupilTarget } from './eyes';

/** `confused`: the 404 pose (head tilt, raised brows, no wave), static. */
export type AvatarState = 'idle' | 'wave' | 'smile' | 'confused';

/** No pointer movement for this long, and the head turns toward the active section. */
export const LOOK_IDLE_MS = 2000;

/**
 * Code-drawn avatar from the board SVG (owner decision 2026-12-01, not Rive), parametric through
 * avatar.config.ts. One API (`state`, `theme`, `lookAt`) so a Rive file can replace it later.
 * Behaviours (Week 4, FR-8/36/43) are browser-only, start after idle and stay off under reduced
 * motion: eyes follow a fine pointer, smile while a "Hire me" CTA is hovered or focused, the head
 * turns toward the active section when the pointer rests, one wave after the hero rise (CSS).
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
    '[style.--av-skin]': 'cfg.skin',
    '[style.--av-neck]': 'cfg.neck',
    '[style.--av-hair]': 'cfg.hair.color',
    '[style.--av-shirt]': 'cfg.shirt.dark',
    '[style.--av-shirt-light]': 'cfg.shirt.light',
    '[style.--av-collar]': 'cfg.collar.dark',
    '[style.--av-collar-light]': 'cfg.collar.light',
    '[style.--av-mouth]': 'cfg.mouth',
  },
})
export class AvatarComponent {
  readonly state = input<AvatarState>('idle');
  /** Force a theme; null follows the page theme (CSS, so prerendered HTML is right for both). */
  readonly theme = input<Theme | null>(null);
  /** A point (viewport px) for the eyes to look at instead of the pointer. */
  readonly lookAt = input<{ x: number; y: number } | null>(null);
  readonly labelDark = input.required<string>();
  readonly labelLight = input.required<string>();

  protected readonly cfg = AVATAR;
  protected readonly mouth = MOUTH;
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
  private readonly pointer = signal<{ x: number; y: number } | null>(null);
  private readonly resting = signal(true);
  /** Behaviours started (browser, motion allowed, after idle). */
  private readonly live = signal(false);
  private wake: () => void = () => undefined;

  constructor() {
    afterNextRender(() => {
      const win = this.doc.defaultView;
      if (!win || this.state() === 'confused') return;
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const start = () => this.start(win);
      if ('requestIdleCallback' in win) win.requestIdleCallback(start);
      else setTimeout(start, 1);
    });
    // lookAt changes wake the eye loop.
    effect(() => {
      this.lookAt();
      this.wake();
    });
    // Head turn: only while the pointer rests (or on touch, where it never moves).
    effect(() => {
      const id = this.scroll.active();
      if (!this.live() || !this.resting() || !id) return this.look.set(0);
      const heading = this.doc.getElementById(id)?.querySelector('h1, h2');
      const svg = this.host.querySelector('svg');
      if (!heading || !svg) return this.look.set(0);
      const h = heading.getBoundingClientRect();
      const a = svg.getBoundingClientRect();
      this.look.set(lookSide(h.left + h.width / 2, a.left + a.width / 2));
    });
  }

  private start(win: Window): void {
    const eyes = this.host.querySelector<SVGGElement>('.av--dark .eyes');
    const box = this.host.parentElement;
    if (!eyes || !box) return;
    let onScreen = false;
    let frame = 0;
    let restTimer = 0;
    const cur = { x: 0, y: 0 };
    const target = () => {
      const at = this.lookAt() ?? this.pointer();
      return at ? pupilTarget(at.x, at.y, box.getBoundingClientRect()) : { x: 0, y: 0 };
    };
    // The eye loop runs only while the avatar is on screen and the pupils still have to move.
    const tick = () => {
      frame = 0;
      const t = target();
      cur.x = lerp(cur.x, t.x);
      cur.y = lerp(cur.y, t.y);
      const done = Math.abs(t.x - cur.x) < 0.01 && Math.abs(t.y - cur.y) < 0.01;
      if (done) Object.assign(cur, t);
      eyes.style.translate = `${cur.x.toFixed(2)}px ${cur.y.toFixed(2)}px`;
      if (!done && onScreen) frame = win.requestAnimationFrame(tick);
      this.host.dataset['eyes'] = frame ? 'live' : 'idle';
    };
    const wake = (this.wake = () => {
      if (!frame && onScreen) frame = win.requestAnimationFrame(tick);
      this.host.dataset['eyes'] = frame ? 'live' : 'idle';
    });
    const io = new IntersectionObserver(([e]) => {
      onScreen = !!e?.isIntersecting;
      if (onScreen) wake();
      else if (frame) {
        win.cancelAnimationFrame(frame);
        frame = 0;
        this.host.dataset['eyes'] = 'idle';
      }
    });
    io.observe(box);
    const fine = win.matchMedia('(pointer: fine)').matches;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      this.pointer.set({ x: e.clientX, y: e.clientY });
      this.resting.set(false);
      win.clearTimeout(restTimer);
      restTimer = win.setTimeout(() => this.resting.set(true), LOOK_IDLE_MS);
      wake();
    };
    if (fine) win.addEventListener('pointermove', onMove, { passive: true });
    this.live.set(true);
    this.destroyRef.onDestroy(() => {
      io.disconnect();
      win.removeEventListener('pointermove', onMove);
      win.cancelAnimationFrame(frame);
      win.clearTimeout(restTimer);
    });
  }
}
