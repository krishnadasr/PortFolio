import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** Something that can play a peek (the frame component). */
export interface Peekable {
  start(): void;
  stop(): void;
}

/** FR-24: a touch peek plays once this much of it is in view. */
export const IN_VIEW = 0.6;

/** The most visible entry at or above the threshold, or null. */
export function mostVisible<T>(ratios: Map<T, number>, threshold = IN_VIEW): T | null {
  let best: T | null = null;
  let bestRatio = threshold;
  for (const [k, r] of ratios) {
    if (r >= bestRatio) {
      best = k;
      bestRatio = r;
    }
  }
  return best;
}

/**
 * Sneak-peek policy (FR-24). Autoplay (hover on desktop, in view on touch) is off under reduced
 * motion and Save-Data: frames then show a play button instead. One peek plays at a time.
 */
@Injectable({ providedIn: 'root' })
export class PeekService {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  /** Hover / in-view playback allowed (false during SSR). */
  readonly autoplay = signal(false);
  /** No hover on this device: peeks play in view (FR-24, FR-35). */
  readonly touch = signal(false);
  private current: Peekable | null = null;
  private io?: IntersectionObserver;
  private readonly ratios = new Map<Peekable, number>();
  private readonly byEl = new Map<Element, Peekable>();

  constructor() {
    const win = this.doc.defaultView;
    if (!this.browser || !win?.matchMedia) return;
    const reduce = win.matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = win.matchMedia('(hover: none), (pointer: coarse)');
    const nav = win.navigator as Navigator & { connection?: { saveData?: boolean } };
    const sync = () => {
      this.autoplay.set(!reduce.matches && !nav.connection?.saveData);
      this.touch.set(coarse.matches);
      if (!this.autoplay()) this.release(this.current);
    };
    reduce.addEventListener('change', sync);
    coarse.addEventListener('change', sync);
    sync();
  }

  /** `p` starts; whatever was playing stops (one at a time). */
  claim(p: Peekable): void {
    if (this.current && this.current !== p) this.current.stop();
    this.current = p;
  }

  release(p: Peekable | null): void {
    if (!p) return;
    if (this.current === p) this.current = null;
    p.stop();
  }

  /** Touch: play the most visible registered peek once ≥ 60 % of it is in view. */
  observe(el: Element, p: Peekable): () => void {
    const IO = this.doc.defaultView?.IntersectionObserver;
    if (!IO) return () => undefined;
    this.io ??= new IO((entries) => this.onView(entries), { threshold: [0, 0.3, IN_VIEW, 0.8, 1] });
    this.byEl.set(el, p);
    this.io.observe(el);
    return () => {
      this.io?.unobserve(el);
      this.byEl.delete(el);
      this.ratios.delete(p);
      if (this.current === p) this.release(p);
    };
  }

  private onView(entries: IntersectionObserverEntry[]): void {
    for (const e of entries) {
      const p = this.byEl.get(e.target);
      if (p) this.ratios.set(p, e.isIntersecting ? e.intersectionRatio : 0);
    }
    if (!this.touch() || !this.autoplay()) return;
    const best = mostVisible(this.ratios);
    if (best && best !== this.current) best.start();
    else if (!best) this.release(this.current);
  }
}
