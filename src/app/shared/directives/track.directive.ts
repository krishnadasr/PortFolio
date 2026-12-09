import { Directive, inject, input } from '@angular/core';
import { AnalyticsService } from '@core/analytics.service';
import type { EventName } from '@content/events';

/** `<a pfTrack="hire_me_click">`: counts the click (CONV-3). The click itself is untouched. */
@Directive({ selector: '[pfTrack]', host: { '(click)': 'analytics.track(pfTrack())' } })
export class TrackDirective {
  readonly pfTrack = input.required<EventName>();
  protected readonly analytics = inject(AnalyticsService);
}
