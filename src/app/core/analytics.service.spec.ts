import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import {
  ANALYTICS_ENABLED,
  AnalyticsService,
  BEACON_SRC,
  EVENT_ENDPOINT,
} from './analytics.service';
import { TrackDirective } from '@shared/directives/track.directive';
import { EVENTS, isEventName, isEventPath } from '@content/events';

describe('AnalyticsService', () => {
  const nav = window.navigator as Navigator & { globalPrivacyControl?: boolean };
  let beacon: ReturnType<typeof vi.fn>;
  const setup = (enabled: boolean) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: ANALYTICS_ENABLED, useValue: enabled },
      ],
    });
    return TestBed.inject(AnalyticsService);
  };
  beforeEach(() => {
    beacon = vi.fn(() => true);
    Object.defineProperty(nav, 'sendBeacon', { value: beacon, configurable: true });
    Object.defineProperty(nav, 'globalPrivacyControl', { value: undefined, configurable: true });
  });
  afterEach(() => {
    document.querySelectorAll(`script[src="${BEACON_SRC}"]`).forEach((s) => s.remove());
    vi.useRealTimers();
  });

  it('production: one beacon to /api/event with { name, path }', async () => {
    setup(true).track('copy_email');
    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0] as [string, Blob];
    expect(url).toBe(EVENT_ENDPOINT);
    expect(JSON.parse(await blob.text())).toEqual({ name: 'copy_email', path: location.pathname });
  });

  it('Global Privacy Control: no beacon, no script', () => {
    Object.defineProperty(nav, 'globalPrivacyControl', { value: true, configurable: true });
    const a = setup(true);
    a.track('hire_me_click');
    a.loadBeacon('0123456789abcdef0123456789abcdef');
    expect(beacon).not.toHaveBeenCalled();
    expect(document.querySelector(`script[src="${BEACON_SRC}"]`)).toBeNull();
  });

  it('dev build: no beacon', () => {
    setup(false).track('hire_me_click');
    expect(beacon).not.toHaveBeenCalled();
  });

  it('never throws when sendBeacon does', () => {
    beacon.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => setup(true).track('cmdk_open')).not.toThrow();
  });

  it('once(): first per page view, again after a navigation', async () => {
    const a = setup(true);
    a.once('peek_play');
    a.once('peek_play');
    expect(beacon).toHaveBeenCalledTimes(1);
    await TestBed.inject(Router).navigateByUrl('/work');
    a.once('peek_play');
    expect(beacon).toHaveBeenCalledTimes(2);
  });

  it('Web Analytics beacon: only with a token, after idle, with the token in data-cf-beacon', () => {
    vi.useFakeTimers();
    const a = setup(true);
    a.loadBeacon('');
    a.loadBeacon(undefined);
    vi.runAllTimers();
    expect(document.querySelector(`script[src="${BEACON_SRC}"]`)).toBeNull();
    a.loadBeacon('0123456789abcdef0123456789abcdef');
    vi.runAllTimers();
    const s = document.querySelector(`script[src="${BEACON_SRC}"]`);
    expect(JSON.parse(s?.getAttribute('data-cf-beacon') ?? '{}')).toEqual({
      token: '0123456789abcdef0123456789abcdef',
      spa: true,
    });
  });

  it('pfTrack counts a click', () => {
    @Component({
      imports: [TrackDirective],
      template: '<a href="#x" pfTrack="resume_download">r</a>',
    })
    class HostComponent {}
    setup(true);
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    (f.nativeElement.querySelector('a') as HTMLElement).click();
    expect(beacon).toHaveBeenCalledTimes(1);
  });

  it('allow-list and path checks', () => {
    expect(EVENTS).toHaveLength(12);
    expect(isEventName('note_view')).toBe(true);
    expect(isEventName('evil')).toBe(false);
    expect(isEventPath('/work/my-shop')).toBe(true);
    expect(isEventPath('https://x.dev/')).toBe(false);
    expect(isEventPath('/' + 'a'.repeat(300))).toBe(false);
  });
});
