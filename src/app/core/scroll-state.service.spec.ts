import { TestBed } from '@angular/core/testing';
import { ScrollStateService } from './scroll-state.service';

describe('ScrollStateService', () => {
  it('tracks scrolled state and the active section', async () => {
    const el = document.createElement('div');
    el.id = 'about';
    el.getBoundingClientRect = () => ({ top: 100, bottom: 900 }) as DOMRect;
    document.body.appendChild(el);
    Object.defineProperty(window, 'scrollY', { value: 120, configurable: true });
    const s = TestBed.inject(ScrollStateService);
    s.track(['about', 'missing']);
    // The first read runs after the next frame has painted (rAF, then a task).
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
    expect(s.scrolled()).toBe(true);
    expect(s.active()).toBe('about');
    el.getBoundingClientRect = () => ({ top: 700, bottom: 1500 }) as DOMRect;
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    window.dispatchEvent(new Event('scroll'));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(s.scrolled()).toBe(false);
    expect(s.active()).toBeNull();
    s.track(['about']);
    el.remove();
  });
});
