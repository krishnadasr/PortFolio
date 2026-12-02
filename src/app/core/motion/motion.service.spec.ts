import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { MotionService } from './motion.service';

type Listener = (e: { matches: boolean }) => void;

/** matchMedia stub: reduced motion and fine pointer are switchable; change listeners are kept. */
function media(reduce: boolean, fine = true) {
  const listeners: Listener[] = [];
  const state = { reduce, fine };
  window.matchMedia = ((q: string) => ({
    matches: q.includes('reduced-motion')
      ? state.reduce
      : q.includes('pointer')
        ? state.fine
        : false,
    addEventListener: (_: string, l: Listener) => listeners.push(l),
    removeEventListener: () => undefined,
  })) as unknown as typeof window.matchMedia;
  return {
    state,
    set(r: boolean) {
      state.reduce = r;
      listeners.forEach((l) => l({ matches: r }));
    },
  };
}

/** jsdom has no ResizeObserver; Lenis only needs the methods to exist. */
class RO {
  observe = () => undefined;
  unobserve = () => undefined;
  disconnect = () => undefined;
}

describe('MotionService', () => {
  beforeAll(() => {
    (window as unknown as { ResizeObserver: typeof RO }).ResizeObserver ??= RO;
  });
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.className = '';
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('does nothing on the server', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const s = TestBed.inject(MotionService);
    const add = vi.spyOn(document, 'addEventListener');
    s.start();
    expect(add).not.toHaveBeenCalled();
    expect(s.ready()).toBe(false);
  });

  it('loads nothing under reduced motion', () => {
    media(true);
    const s = TestBed.inject(MotionService);
    const load = vi.spyOn(s, 'load');
    s.start();
    s.start(); // idempotent
    expect(load).not.toHaveBeenCalled();
  });

  it('loads after idle (setTimeout fallback without requestIdleCallback)', () => {
    media(false);
    vi.useFakeTimers();
    const w = window as { requestIdleCallback?: unknown };
    const ric = w.requestIdleCallback;
    w.requestIdleCallback = undefined;
    const s = TestBed.inject(MotionService);
    const load = vi.spyOn(s, 'load').mockResolvedValue();
    s.start();
    vi.advanceTimersByTime(1199);
    expect(load).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(load).toHaveBeenCalledTimes(1);
    w.requestIdleCallback = ric;
  });

  it('with a fine pointer: GSAP + Lenis, stops Lenis while the page is locked, reverts on reduced motion', async () => {
    const m = media(false, true);
    const s = TestBed.inject(MotionService);
    expect(s.quickTo({}, 'x', {})).toBeNull();
    await s.load();
    await s.load(); // idempotent
    expect(s.ready()).toBe(true);
    expect(s.smooth).toBe(true);

    document.documentElement.classList.add('is-locked');
    await Promise.resolve();
    expect(document.documentElement.classList.contains('lenis-stopped')).toBe(true);
    document.documentElement.classList.remove('is-locked');
    await Promise.resolve();
    expect(document.documentElement.classList.contains('lenis-stopped')).toBe(false);

    const pos = { x: 0 };
    expect(typeof s.quickTo(pos, 'x', { duration: 0 })).toBe('function');

    // reveal hides only what is below the viewport
    const [above, below] = ['a', 'b'].map((id) => {
      const el = document.createElement('div');
      el.id = id;
      document.body.appendChild(el);
      return el;
    }) as unknown as [HTMLElement, HTMLElement];
    vi.spyOn(below, 'getBoundingClientRect').mockReturnValue({ top: 5000 } as DOMRect);
    s.reveal(above, [above]);
    s.reveal(below, [above, below], 0.08);
    expect(above.style.opacity).toBe('');
    expect(below.style.opacity).toBe('0');

    m.state.reduce = true;
    s.stop();
    expect(below.style.opacity).toBe('');
    expect(s.ready()).toBe(false);
    expect(s.smooth).toBe(false);
  });

  it('touch: GSAP only, no Lenis; aborts if reduced motion turned on while loading', async () => {
    media(false, false);
    const s = TestBed.inject(MotionService);
    await s.load();
    expect(s.ready()).toBe(true);
    expect(s.smooth).toBe(false);
    s.stop();

    const m = media(false, true);
    const late = TestBed.inject(MotionService);
    const p = late.load();
    m.state.reduce = true;
    await p;
    expect(late.ready()).toBe(false);
  });

  it('reduced motion switches mid-session: off → stop, on → load', () => {
    const m = media(false);
    const s = TestBed.inject(MotionService);
    const stop = vi.spyOn(s, 'stop');
    const load = vi.spyOn(s, 'load').mockResolvedValue();
    s.start();
    m.set(true);
    expect(stop).toHaveBeenCalled();
    m.set(false);
    expect(load).toHaveBeenCalled();
  });

  it('same-page anchors: offset scroll, hash, focus on the heading; other links untouched', () => {
    media(true);
    const s = TestBed.inject(MotionService);
    s.start();
    document.body.innerHTML = `<a id="go" href="#about">About</a><a id="ext" href="/privacy">P</a>
      <a id="skip" href="#main">Skip</a><section id="about"><h2>About</h2></section>`;
    const section = document.getElementById('about') as HTMLElement;
    const h2 = section.querySelector('h2') as HTMLElement;
    for (const el of [section, h2])
      vi.spyOn(el, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
    vi.spyOn(h2, 'offsetTop', 'get').mockReturnValue(500);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);

    (document.getElementById('go') as HTMLAnchorElement).click();
    expect(scrollTo).toHaveBeenCalledWith({ top: 500 - 24, behavior: 'auto' });
    expect(location.hash).toBe('#about');
    expect(document.activeElement).toBe(h2);

    scrollTo.mockClear();
    const ext = document.getElementById('ext') as HTMLAnchorElement;
    ext.addEventListener('click', (e) => e.preventDefault());
    ext.click();
    (document.getElementById('skip') as HTMLAnchorElement).click();
    const modified = new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true });
    document.getElementById('go')?.dispatchEvent(modified);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrollTo goes through Lenis when it is active', async () => {
    media(false, true);
    const s = TestBed.inject(MotionService);
    await s.load();
    const native = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    s.scrollTo(0);
    expect(native).not.toHaveBeenCalled();
    s.stop();
    s.scrollTo(0);
    expect(native).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('re-issues a native smooth scroll that stopped short (WebKit), at most twice, never against the user', () => {
    media(false, false);
    const s = TestBed.inject(MotionService);
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const run = () => {
      for (let i = 0; i < 100 && frames.length; i++) frames.shift()?.(0);
    };
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(10_000);
    s.scrollTo(500); // scrollY stays 0 in jsdom: the scroll "stalls"
    run();
    expect(scrollTo).toHaveBeenCalledTimes(3);

    scrollTo.mockClear();
    s.scrollTo(500);
    window.dispatchEvent(new Event('wheel'));
    run();
    expect(scrollTo).toHaveBeenCalledTimes(1);
  });
});
