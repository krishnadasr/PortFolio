import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { activeSection, isScrolled } from './scroll';

/** Header scroll state and scroll-spy, rAF-throttled, browser only. */
@Injectable({ providedIn: 'root' })
export class ScrollStateService {
  private readonly doc = inject(DOCUMENT);
  readonly scrolled = signal(false);
  readonly active = signal<string | null>(null);
  private ids: readonly string[] = [];
  private started = false;

  /** Start tracking the given section ids (call from afterNextRender). */
  track(ids: readonly string[]): void {
    this.ids = ids;
    const win = this.doc.defaultView;
    if (this.started || !win || !isPlatformBrowser(this.platformId)) {
      this.update();
      return;
    }
    this.started = true;
    let queued = false;
    const onScroll = () => {
      if (queued) return;
      queued = true;
      win.requestAnimationFrame(() => {
        queued = false;
        this.update();
      });
    };
    win.addEventListener('scroll', onScroll, { passive: true });
    win.addEventListener('resize', onScroll, { passive: true });
    // First read in the next frame: a synchronous getBoundingClientRect here forced a full layout
    // mid-hydration (≈ 245 ms at 4× CPU, the largest long task on /; week-4 Task 0).
    onScroll();
  }

  private readonly platformId = inject(PLATFORM_ID);

  private update(): void {
    const win = this.doc.defaultView;
    if (!win) return;
    this.scrolled.set(isScrolled(win.scrollY));
    const boxes = [];
    for (const id of this.ids) {
      const el = this.doc.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      boxes.push({ id, top: r.top, bottom: r.bottom });
    }
    this.active.set(activeSection(boxes, win.innerHeight));
  }
}
