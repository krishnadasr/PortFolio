import { TestBed } from '@angular/core/testing';
import { IN_VIEW, PeekService, mostVisible, type Peekable } from './peek.service';

const peek = (): Peekable & { started: number; stopped: number } => {
  const p = {
    started: 0,
    stopped: 0,
    start: () => p.started++,
    stop: () => p.stopped++,
  };
  return p;
};

describe('mostVisible', () => {
  it('picks the highest ratio at or above 60 %', () => {
    const [a, b, c] = ['a', 'b', 'c'];
    expect(mostVisible(new Map([[a, 0.5]]))).toBeNull();
    expect(mostVisible(new Map([[a, IN_VIEW]]))).toBe(a);
    expect(
      mostVisible(
        new Map([
          [a, 0.7],
          [b, 0.95],
          [c, 0.2],
        ]),
      ),
    ).toBe(b);
  });
});

describe('PeekService', () => {
  it('plays one peek at a time', () => {
    const s = TestBed.inject(PeekService);
    const [a, b] = [peek(), peek()];
    s.claim(a);
    s.claim(b);
    expect(a.stopped).toBe(1);
    s.claim(b);
    expect(b.stopped).toBe(0);
    s.release(b);
    expect(b.stopped).toBe(1);
    s.release(null);
  });

  it('without IntersectionObserver, observing is a no-op', () => {
    const s = TestBed.inject(PeekService);
    const io = globalThis.IntersectionObserver;
    Object.defineProperty(window, 'IntersectionObserver', { value: undefined, configurable: true });
    try {
      expect(s.observe(document.createElement('div'), peek())()).toBeUndefined();
    } finally {
      Object.defineProperty(window, 'IntersectionObserver', { value: io, configurable: true });
    }
  });

  it('on touch, starts the most visible peek and stops it when it leaves', () => {
    let cb: IntersectionObserverCallback = () => undefined;
    class FakeIO {
      constructor(fn: IntersectionObserverCallback) {
        cb = fn;
      }
      observe = vi.fn();
      unobserve = vi.fn();
    }
    const io = globalThis.IntersectionObserver;
    Object.defineProperty(window, 'IntersectionObserver', { value: FakeIO, configurable: true });
    // The fake has no disconnect(); leaking it breaks @defer (on viewport) cleanup in later specs.
    onTestFinished(() => {
      Object.defineProperty(window, 'IntersectionObserver', { value: io, configurable: true });
    });
    const s = TestBed.inject(PeekService);
    s.autoplay.set(true);
    s.touch.set(true);
    const [a, b] = [peek(), peek()];
    const [ea, eb] = [document.createElement('div'), document.createElement('div')];
    s.observe(ea, a);
    const off = s.observe(eb, b);
    const entry = (target: Element, r: number) =>
      ({ target, intersectionRatio: r, isIntersecting: r > 0 }) as IntersectionObserverEntry;
    cb([entry(ea, 0.7), entry(eb, 0.9)], {} as IntersectionObserver);
    expect(b.started).toBe(1);
    expect(a.started).toBe(0);
    s.claim(b);
    cb([entry(eb, 0.1)], {} as IntersectionObserver);
    expect(a.started).toBe(1);
    s.claim(a);
    cb([entry(ea, 0)], {} as IntersectionObserver);
    expect(a.stopped).toBe(1);
    off();
  });
});
