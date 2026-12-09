import {
  DOCUMENT,
  Injectable,
  InjectionToken,
  PLATFORM_ID,
  inject,
  isDevMode,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { SITE } from '@content/site.config';
import type { EventName } from '@content/events';

/** Production builds only; tests override it. */
export const ANALYTICS_ENABLED = new InjectionToken<boolean>('ANALYTICS_ENABLED', {
  factory: () => !isDevMode(),
});
export const BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';
export const EVENT_ENDPOINT = '/api/event';

/**
 * Analytics (CONV-2, CONV-3; docs/ANALYTICS.md). `loadBeacon()`: Cloudflare Web Analytics
 * (cookie-free), after idle, only when `SITE.analyticsToken` is set. `track()`: one anonymous
 * `sendBeacon` to our own /api/event. Both: browser and production only, and nothing at all when
 * the visitor sends Global Privacy Control. Never blocks a click or a navigation.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly doc = inject(DOCUMENT);
  private readonly enabled = inject(ANALYTICS_ENABLED) && isPlatformBrowser(inject(PLATFORM_ID));
  /** `once()` keys, cleared on every navigation: "first per page view". */
  private readonly sent = new Set<string>();

  constructor() {
    if (this.enabled)
      inject(Router).events.subscribe((e) => e instanceof NavigationEnd && this.sent.clear());
  }

  private allowed(): boolean {
    const nav = this.doc.defaultView?.navigator as
      (Navigator & { globalPrivacyControl?: boolean }) | undefined;
    return this.enabled && !!nav && nav.globalPrivacyControl !== true;
  }

  track(name: EventName): void {
    if (!this.allowed()) return;
    const win = this.doc.defaultView;
    try {
      const body = JSON.stringify({ name, path: win?.location.pathname ?? '/' });
      win?.navigator.sendBeacon?.(EVENT_ENDPOINT, new Blob([body], { type: 'application/json' }));
    } catch {
      // A failed count must never affect the page.
    }
  }

  /** `track()` at most once per page view (first peek play). */
  once(name: EventName): void {
    if (this.sent.has(name)) return;
    this.sent.add(name);
    this.track(name);
  }

  /** Call from afterNextRender: the beacon script after idle, if a token is configured. */
  loadBeacon(token = SITE.analyticsToken): void {
    const win = this.doc.defaultView;
    if (!token || !win || !this.allowed()) return;
    const add = () => {
      const s = this.doc.createElement('script');
      s.defer = true;
      s.src = BEACON_SRC;
      s.setAttribute('data-cf-beacon', JSON.stringify({ token, spa: true }));
      this.doc.body.appendChild(s);
    };
    // requestIdleCallback is missing in Safari < 18.
    if (typeof win.requestIdleCallback === 'function') win.requestIdleCallback(add);
    else win.setTimeout(add, 1);
  }
}
