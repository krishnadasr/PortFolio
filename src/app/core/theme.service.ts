import { DOCUMENT, Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'dark' | 'light';
export const THEME_KEY = 'theme';

/**
 * FR-4: saved choice → system preference → dark.
 * `systemPrefersDark` is null when the system preference is unknown (no matchMedia, no preference).
 * Keep in sync with the inline bootstrap script in src/index.html.
 */
export function resolveTheme(saved: string | null, systemPrefersDark: boolean | null): Theme {
  if (saved === 'light' || saved === 'dark') return saved;
  return systemPrefersDark === false ? 'light' : 'dark';
}

/** Reads the system preference; null when unknown. */
export function systemPrefersDark(win: Window | null | undefined): boolean | null {
  if (!win || typeof win.matchMedia !== 'function') return null;
  if (win.matchMedia('(prefers-color-scheme: light)').matches) return false;
  if (win.matchMedia('(prefers-color-scheme: dark)').matches) return true;
  return null;
}

/** Radius that covers the viewport from (x, y). */
export function revealRadius(x: number, y: number, w: number, h: number): number {
  return Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
}

function readSaved(win: Window): string | null {
  try {
    return win.localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly theme = signal<Theme>('dark');

  constructor() {
    const win = this.doc.defaultView;
    if (!this.browser || !win) return;
    const current = this.doc.documentElement.dataset['theme'];
    this.theme.set(
      current === 'light' || current === 'dark'
        ? current
        : resolveTheme(readSaved(win), systemPrefersDark(win)),
    );
    // Follow the system only while the visitor has not chosen.
    win.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
      if (readSaved(win) === null) this.apply(resolveTheme(null, systemPrefersDark(win)));
    });
  }

  /** Flip the theme with a circle reveal from (x, y); cross-fade fallback; instant under reduced motion. */
  toggle(x?: number, y?: number): void {
    const win = this.doc.defaultView;
    if (!win) return;
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    try {
      win.localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage blocked: theme still switches for this visit */
    }
    const reduce = win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduce) {
      this.apply(next);
      return;
    }
    const root = this.doc.documentElement;
    if (typeof this.doc.startViewTransition !== 'function') {
      this.apply(next);
      root.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
      return;
    }
    const w = win.innerWidth;
    const h = win.innerHeight;
    const cx = x ?? w / 2;
    const cy = y ?? 0;
    const transition = this.doc.startViewTransition(() => this.apply(next));
    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${cx}px ${cy}px)`,
              `circle(${revealRadius(cx, cy, w, h)}px at ${cx}px ${cy}px)`,
            ],
          },
          {
            duration: 500,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => undefined);
  }

  private apply(theme: Theme): void {
    this.doc.documentElement.dataset['theme'] = theme;
    this.theme.set(theme);
  }
}
