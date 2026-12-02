import {
  Directive,
  ElementRef,
  PLATFORM_ID,
  afterNextRender,
  inject,
  DestroyRef,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MotionService } from '@core/motion/motion.service';

/** Max pull in px (motion spec: ≤ 6 px). */
export const MAGNET_MAX = 6;
const LERP = 0.2;

/** Target offset for a pointer at (dx, dy) from the centre of a box of half-size (hw, hh). */
export function magnetTarget(
  dx: number,
  dy: number,
  hw: number,
  hh: number,
): { x: number; y: number } {
  const clamp = (v: number) => Math.max(-1, Math.min(1, v));
  return {
    x: clamp(dx / Math.max(hw, 1)) * MAGNET_MAX,
    y: clamp(dy / Math.max(hh, 1)) * MAGNET_MAX,
  };
}

/**
 * Magnetic CTA: follows a fine pointer up to 6 px via `translate`. Uses `gsap.quickTo` once the
 * motion layer is ready, a rAF + lerp loop before that. Off on touch / reduced motion.
 */
@Directive({ selector: '[pfMagnetic]' })
export class MagneticDirective {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    const destroyRef = inject(DestroyRef);
    const motion = inject(MotionService);
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    afterNextRender(() => {
      const el = this.el.nativeElement;
      const win = el.ownerDocument.defaultView;
      if (!win?.matchMedia?.('(pointer: fine)').matches) return;
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      let tx = 0;
      let ty = 0;
      let x = 0;
      let y = 0;
      let raf = 0;
      const tick = () => {
        x += (tx - x) * LERP;
        y += (ty - y) * LERP;
        if (Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05) {
          x = tx;
          y = ty;
          raf = 0;
        } else {
          raf = win.requestAnimationFrame(tick);
        }
        el.style.translate = x === 0 && y === 0 ? '' : `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      };
      // GSAP path: tween a plain {x, y} and write `translate` (keeps the hover lift's `transform`).
      const pos = { x: 0, y: 0 };
      const render = () => {
        x = pos.x;
        y = pos.y;
        el.style.translate = x === 0 && y === 0 ? '' : `${x.toFixed(2)}px ${y.toFixed(2)}px`;
      };
      let qx: ((v: number) => void) | null = null;
      let qy: ((v: number) => void) | null = null;
      const kick = () => {
        if (!qx && motion.ready()) {
          pos.x = x;
          pos.y = y;
          const vars = { duration: 0.4, ease: 'power3', onUpdate: render };
          qx = motion.quickTo(pos, 'x', vars);
          qy = motion.quickTo(pos, 'y', vars);
        }
        if (qx && qy && motion.ready()) {
          win.cancelAnimationFrame(raf);
          raf = 0;
          qx(tx);
          qy(ty);
          return;
        }
        if (!raf) raf = win.requestAnimationFrame(tick);
      };
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        const r = el.getBoundingClientRect();
        // Measure from the resting box, not the shifted one.
        const t = magnetTarget(
          e.clientX - (r.left - x + r.width / 2),
          e.clientY - (r.top - y + r.height / 2),
          r.width / 2,
          r.height / 2,
        );
        tx = t.x;
        ty = t.y;
        kick();
      };
      const leave = () => {
        tx = 0;
        ty = 0;
        kick();
      };
      el.addEventListener('pointermove', move);
      el.addEventListener('pointerleave', leave);
      destroyRef.onDestroy(() => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
        win.cancelAnimationFrame(raf);
      });
    });
  }
}
