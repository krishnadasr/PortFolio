import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Project } from '@content/types';
import { PeekService, type Peekable } from '@core/peek.service';
import { AnalyticsService } from '@core/analytics.service';
import { clock, srcset } from '@core/media';

export type FrameVariant = 'featured' | 'card' | 'preview';

/**
 * Project media (FR-24): the poster, or the boards' CSS browser-frame mock when there is none, and
 * the sneak peek. The video has no `src` until it should play (`preload="none"`, nothing loads
 * before hover or view). `featured` = Home featured card (browser chrome), `card` = HomeMobile card
 * / Grid view, `preview` = the List view's floating preview.
 */
@Component({
  selector: 'pf-frame',
  templateUrl: './frame.component.html',
  styleUrl: './frame.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"frame frame--" + variant()',
    '[class.is-playing]': 'playing()',
  },
})
export class FrameComponent implements Peekable {
  readonly project = input.required<Project>();
  readonly variant = input<FrameVariant>('card');
  /** Width of the mock's first text bar (the boards vary it per card). */
  readonly bar = input('62%');
  /** Touch: play while ≥ 60 % in view (one at a time). */
  readonly inView = input(false);

  private readonly peeks = inject(PeekService);
  private readonly analytics = inject(AnalyticsService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  protected readonly playing = signal(false);
  protected readonly time = signal(0);
  /** After hydration: the play button depends on browser-only state. */
  protected readonly ready = signal(false);
  protected readonly playLabel = PROFILE.work.playPreview;
  protected readonly clock = clock;
  protected readonly srcset = srcset;
  protected readonly peek = computed(() => this.project().media.peek);
  protected readonly poster = computed(() => this.project().media.poster);
  /** Reduced motion / Save-Data: no autoplay, a play button instead (FR-24). */
  protected readonly manual = computed(
    () => this.ready() && !!this.peek() && !this.peeks.autoplay(),
  );
  readonly elapsed = computed(() => clock(this.time()));

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.ready.set(true);
      if (this.inView() && this.peek()) destroyRef.onDestroy(this.peeks.observe(this.host, this));
      // Browser only: on the server nothing plays, and the SSR DOM has no HTMLMediaElement.pause().
      destroyRef.onDestroy(() => this.peeks.release(this));
    });
  }

  /** Hover (desktop): plays only when autoplay is allowed. */
  hover(on: boolean): void {
    if (!on) this.peeks.release(this);
    else if (this.peeks.autoplay()) this.start();
  }

  start(): void {
    const v = this.video()?.nativeElement;
    const peek = this.peek();
    if (!v || !peek) return;
    this.peeks.claim(this);
    const src = v.canPlayType('video/webm; codecs="vp9"') ? peek.webm : peek.mp4;
    if (v.getAttribute('src') !== src) v.src = src; // the List preview reuses one frame per row
    this.playing.set(true);
    this.analytics.once('peek_play');
    v.play().catch(() => this.playing.set(false));
  }

  stop(): void {
    this.video()?.nativeElement.pause();
    this.playing.set(false);
  }

  protected toggle(e: Event): void {
    e.preventDefault();
    e.stopPropagation();
    if (this.playing()) this.peeks.release(this);
    else this.start();
  }

  protected onTime(v: HTMLVideoElement): void {
    this.time.set(v.currentTime);
  }
}
