import { DestroyRef, afterNextRender, inject } from '@angular/core';

/**
 * Pause ambient loops while `host` is off-screen: toggles `is-offscreen`, which the global styles turn
 * into `animation-play-state: paused` for every descendant. Call from a constructor.
 */
export function pauseOffscreen(host: HTMLElement): void {
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    const IO = host.ownerDocument.defaultView?.IntersectionObserver;
    if (!IO) return;
    const io = new IO(([entry]) => host.classList.toggle('is-offscreen', !entry?.isIntersecting));
    io.observe(host);
    destroyRef.onDestroy(() => io.disconnect());
  });
}
