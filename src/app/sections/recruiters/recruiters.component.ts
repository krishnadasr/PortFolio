import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  booleanAttribute,
  inject,
  input,
  signal,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { ClipboardService } from '@core/clipboard.service';
import { RevealDirective } from '@shared/directives/reveal.directive';
import { TrackDirective } from '@shared/directives/track.directive';
import { AnalyticsService } from '@core/analytics.service';

/** How long "Copied ✓" stays before the label returns. */
export const COPIED_MS = 2000;

/**
 * For recruiters (FR-37). Desktop: its own section with Copy email. `compact`: the HomeMobile card
 * inside About (resume only; Copy email lives in Contact on mobile).
 */
@Component({
  selector: 'pf-recruiters',
  imports: [RevealDirective, TrackDirective],
  templateUrl: './recruiters.component.html',
  styleUrl: './recruiters.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecruitersComponent {
  readonly compact = input(false, { transform: booleanAttribute });
  protected readonly copy = PROFILE.recruiters;
  protected readonly facts = PROFILE.facts;
  protected readonly site = SITE;
  /** idle → copied (2 s) → idle; failed shows the address as text. */
  protected readonly state = signal<'idle' | 'copied' | 'failed'>('idle');
  private readonly clipboard = inject(ClipboardService);
  private readonly analytics = inject(AnalyticsService);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected async copyEmail(): Promise<void> {
    this.analytics.track('copy_email');
    const ok = await this.clipboard.copy(SITE.email);
    clearTimeout(this.timer);
    this.state.set(ok ? 'copied' : 'failed');
    if (ok) this.timer = setTimeout(() => this.state.set('idle'), COPIED_MS);
  }
}
