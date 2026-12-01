import { TestBed } from '@angular/core/testing';
import { DOCUMENT, PLATFORM_ID } from '@angular/core';
import {
  THEME_KEY,
  ThemeService,
  resolveTheme,
  revealRadius,
  systemPrefersDark,
} from './theme.service';

describe('resolveTheme', () => {
  it.each([
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    [null, true, 'dark'],
    [null, false, 'light'],
    ['blue', false, 'light'],
    [null, null, 'dark'],
  ] as const)('saved %s, system dark %s → %s', (saved, sys, expected) => {
    expect(resolveTheme(saved, sys)).toBe(expected);
  });
});

describe('systemPrefersDark', () => {
  const win = (light: boolean, dark: boolean) =>
    ({
      matchMedia: (q: string) => ({ matches: q.includes('light') ? light : dark }),
    }) as unknown as Window;
  it('is null without matchMedia', () => {
    expect(systemPrefersDark({} as Window)).toBeNull();
    expect(systemPrefersDark(null)).toBeNull();
  });
  it('reads light, dark and no preference', () => {
    expect(systemPrefersDark(win(true, false))).toBe(false);
    expect(systemPrefersDark(win(false, true))).toBe(true);
    expect(systemPrefersDark(win(false, false))).toBeNull();
  });
});

describe('revealRadius', () => {
  it('reaches the farthest corner', () => {
    expect(revealRadius(0, 0, 300, 400)).toBe(500);
    expect(revealRadius(300, 400, 300, 400)).toBe(500);
  });
});

describe('ThemeService', () => {
  let root: HTMLElement;
  beforeEach(() => {
    localStorage.clear();
    root = TestBed.inject(DOCUMENT).documentElement;
    root.dataset['theme'] = 'dark';
  });

  it('starts from the attribute set by the inline script', () => {
    root.dataset['theme'] = 'light';
    expect(TestBed.inject(ThemeService).theme()).toBe('light');
  });

  it('toggles, applies the attribute and persists the choice (reduced motion path)', () => {
    vi.stubGlobal(
      'matchMedia',
      (q: string) =>
        ({
          matches: q.includes('reduce'),
          addEventListener: () => undefined,
        }) as unknown as MediaQueryList,
    );
    const s = TestBed.inject(ThemeService);
    s.toggle(10, 10);
    expect(s.theme()).toBe('light');
    expect(root.dataset['theme']).toBe('light');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
    s.toggle();
    expect(root.dataset['theme']).toBe('dark');
    vi.unstubAllGlobals();
  });

  it('uses a view transition when available', async () => {
    const doc = TestBed.inject(DOCUMENT);
    const animate = vi.fn();
    root.animate = animate as unknown as typeof root.animate;
    const start = vi.fn((cb: () => void) => {
      cb();
      return { ready: Promise.resolve() };
    });
    (doc as unknown as { startViewTransition: unknown }).startViewTransition = start;
    const s = TestBed.inject(ThemeService);
    s.toggle(5, 5);
    await Promise.resolve();
    await Promise.resolve();
    expect(start).toHaveBeenCalled();
    expect(root.dataset['theme']).toBe('light');
    expect(animate).toHaveBeenCalledWith(
      expect.objectContaining({ clipPath: expect.any(Array) }),
      expect.objectContaining({ duration: 500, pseudoElement: '::view-transition-new(root)' }),
    );
    delete (doc as unknown as { startViewTransition?: unknown }).startViewTransition;
  });

  it('cross-fades when view transitions are unsupported', () => {
    const animate = vi.fn();
    root.animate = animate as unknown as typeof root.animate;
    const s = TestBed.inject(ThemeService);
    s.toggle();
    expect(animate).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ duration: 250 }),
    );
  });

  it('does nothing on the server', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    root.dataset['theme'] = 'light';
    expect(TestBed.inject(ThemeService).theme()).toBe('dark');
  });
});
