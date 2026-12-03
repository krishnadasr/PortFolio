import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Project } from '@content/types';
import { frameFactor, lerp } from '@core/media';
import { MotionService } from '@core/motion/motion.service';
import { FrameComponent } from '@shared/frame/frame.component';

/** Motion spec: the preview follows the cursor with lerp 0.15 per 60 fps frame. */
export const FOLLOW = 0.15;
/** Preview top-left relative to the cursor (row 1 hovered ↔ preview at top 40 px, as drawn). */
export const OFFSET = { x: 24, y: -24 } as const;

/** Clamp the preview's top-left so the whole card stays inside the list. */
export function clampInto(
  x: number,
  y: number,
  box: { w: number; h: number },
  area: { w: number; h: number },
): { x: number; y: number } {
  const clamp = (v: number, max: number) => Math.max(0, Math.min(v, Math.max(0, max)));
  return { x: clamp(x, area.w - box.w), y: clamp(y, area.h - box.h) };
}

/**
 * List view hover preview (FR-35, interaction 2): a glass card rotated −3° that follows a fine
 * pointer with lerp 0.15 (on the GSAP ticker once the motion layer runs, rAF before) and plays the
 * hovered row's peek, or shows the mock. Decorative: aria-hidden, no pointer events.
 */
@Component({
  selector: 'pf-work-preview',
  imports: [FrameComponent],
  template: `
    @if (project(); as p) {
      <pf-frame #frame [project]="p" variant="preview" />
      @if (p.media.peek) {
        <div class="pv__cap">
          <span>{{ playing }} · {{ frame.elapsed() }}</span>
        </div>
      }
    }
  `,
  styleUrl: './work-preview.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'pv glass',
    'aria-hidden': 'true',
    'data-overlap-ok': '',
    '[class.is-on]': 'on()',
  },
})
export class WorkPreviewComponent {
  readonly project = input<Project | null>(null);
  /** The list: pointer area and bounds. */
  readonly area = input.required<HTMLElement>();

  protected readonly playing = PROFILE.work.playing;
  protected readonly on = signal(false);
  private readonly frame = viewChild(FrameComponent);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly motion = inject(MotionService);
  private readonly injector = inject(Injector);
  private pos = { x: 0, y: 0 };
  private target = { x: 0, y: 0 };
  private raf = 0;
  private ticking = false;
  private last = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const area = this.area();
      const move = (e: PointerEvent) => this.follow(e);
      const leave = () => this.hide();
      area.addEventListener('pointermove', move);
      area.addEventListener('pointerleave', leave);
      destroyRef.onDestroy(() => {
        area.removeEventListener('pointermove', move);
        area.removeEventListener('pointerleave', leave);
        this.stopTick();
      });
    });
  }

  /** A row was entered: appear at the cursor (no sweep from the last spot) and play its peek. */
  show(e: PointerEvent): void {
    const first = !this.on();
    this.on.set(true);
    this.follow(e);
    if (first) this.place(this.target);
    afterNextRender(() => this.frame()?.hover(true), { injector: this.injector });
  }

  hide(): void {
    this.on.set(false);
    this.frame()?.hover(false);
    this.stopTick();
  }

  private follow(e: PointerEvent): void {
    if (e.pointerType !== 'mouse' || !this.on()) return;
    const a = this.area().getBoundingClientRect();
    this.target = clampInto(
      e.clientX - a.left + OFFSET.x,
      e.clientY - a.top + OFFSET.y,
      { w: this.el.offsetWidth, h: this.el.offsetHeight },
      { w: a.width, h: a.height },
    );
    const win = this.el.ownerDocument.defaultView;
    if (win?.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.place(this.target); // no easing under reduced motion
      return;
    }
    this.startTick();
  }

  private readonly tick = () => {
    const now = performance.now();
    const t = frameFactor(FOLLOW, now - this.last);
    this.last = now;
    const x = lerp(this.pos.x, this.target.x, t);
    const y = lerp(this.pos.y, this.target.y, t);
    const done = Math.abs(x - this.target.x) < 0.1 && Math.abs(y - this.target.y) < 0.1;
    this.place(done ? this.target : { x, y });
    if (done) this.stopTick();
    else if (!this.motion.ready()) this.raf = requestAnimationFrame(this.tick);
  };

  private startTick(): void {
    if (this.ticking) return;
    this.ticking = true;
    this.last = performance.now() - 1000 / 60;
    // Same frame clock as Lenis/ScrollTrigger once GSAP runs; rAF before that.
    if (this.motion.ready()) this.motion.onTick(this.tick);
    else this.raf = requestAnimationFrame(this.tick);
  }

  private stopTick(): void {
    this.ticking = false;
    cancelAnimationFrame(this.raf);
    this.motion.offTick(this.tick);
  }

  private place(p: { x: number; y: number }): void {
    this.pos = { ...p };
    this.el.style.translate = `${p.x.toFixed(2)}px ${p.y.toFixed(2)}px`;
  }
}
