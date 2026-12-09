import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Project } from '@content/types';
import { clock } from '@core/media';
import { AnalyticsService } from '@core/analytics.service';

/** The URL pill shows the live site's host, else the board's placeholder. */
export function urlLabel(live: string | undefined): string {
  try {
    return live ? new URL(live).host : '[project-url.com]';
  } catch {
    return '[project-url.com]';
  }
}

/**
 * Walkthrough (FR-30): the board's browser frame with a round play button. Nothing loads until play;
 * then a `<video controls>` with default captions takes the screen's place (same box, no CLS) and
 * gets focus. Without a walkthrough the frame stays a mock: no button, no pill.
 */
@Component({
  selector: 'pf-walkthrough',
  template: `
    <div class="wt">
      <div class="wt__chrome" aria-hidden="true">
        <span class="wt__dot"></span><span class="wt__dot"></span><span class="wt__dot"></span>
        <span class="wt__url">{{ url() }}</span>
      </div>
      <div class="wt__screen">
        @if (project().media.walkthrough; as w) {
          @if (playing()) {
            <!-- Hidden until its metadata loads (or fails): the native controls lay out once. -->
            <video
              class="wt__video"
              [class.is-loading]="!ready()"
              (loadedmetadata)="loaded($event)"
              (error)="loaded($event)"
              controls
              playsinline
              preload="auto"
              [src]="w.src"
              [attr.aria-label]="copy.walkthrough + ': ' + project().title"
            >
              <track kind="captions" srclang="en" label="English" default [src]="w.captions" />
            </video>
          }
          @if (!ready()) {
            <button
              type="button"
              class="wt__play"
              [attr.aria-busy]="playing()"
              [attr.aria-label]="copy.playWalkthrough"
              (click)="play()"
            >
              <svg width="30" height="30" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M3 1.5l6 3.5-6 3.5z" />
              </svg>
            </button>
          }
        }
      </div>
      @if (project().media.walkthrough && !playing()) {
        <span class="wt__pill glass" aria-hidden="true">{{ pill() }}</span>
      }
    </div>
  `,
  styleUrl: './walkthrough.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WalkthroughComponent {
  readonly project = input.required<Project>();
  protected readonly copy = PROFILE.work;
  protected readonly playing = signal(false);
  protected readonly ready = signal(false);
  protected readonly url = computed(() => urlLabel(this.project().links.live));
  protected readonly pill = computed(() => {
    const w = this.project().media.walkthrough;
    return w ? `${this.copy.walkthrough} · ${clock(w.seconds)} · CC` : '';
  });
  private readonly injector = inject(Injector);
  private readonly analytics = inject(AnalyticsService);

  protected play(): void {
    this.analytics.track('walkthrough_play');
    this.playing.set(true);
  }

  protected loaded(e: Event): void {
    const v = e.target as HTMLVideoElement;
    this.ready.set(true);
    afterNextRender(
      () => {
        v.focus();
        void v.play().catch(() => undefined); // autoplay refused: the controls are there
      },
      { injector: this.injector },
    );
  }
}
