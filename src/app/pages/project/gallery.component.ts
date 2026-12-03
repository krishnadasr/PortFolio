import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Project } from '@content/types';
import { srcset } from '@core/media';
import { trapIndex } from '../../layout/mobile-menu/mobile-menu.component';

/** Next/previous image index, wrapping around. */
export function step(i: number, n: number, by: 1 | -1): number {
  return (i + by + n) % n;
}

/** Horizontal swipe (px) that turns the lightbox page. */
export const SWIPE = 48;

/**
 * Gallery (FR-32): the board's large desktop screenshot plus mobile view and detail. Real screenshots
 * open a lightbox (native modal <dialog>): focus trapped, Esc closes, ←/→ and buttons move, swipe on
 * touch, focus returns to the thumbnail, page (and Lenis) locked. Without screenshots: the board's
 * caption cards, not interactive.
 */
@Component({
  selector: 'pf-gallery',
  templateUrl: './gallery.component.html',
  styleUrl: './gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GalleryComponent {
  readonly project = input.required<Project>();
  protected readonly copy = PROFILE.work;
  protected readonly srcset = srcset;
  protected readonly shots = computed(() => this.project().media.gallery);
  protected readonly hints = [
    this.copy.galleryHint.desktop,
    this.copy.galleryHint.mobile,
    this.copy.galleryHint.detail,
  ];
  protected readonly index = signal(0);
  protected readonly current = computed(() => this.shots()[this.index()]);
  protected readonly counter = computed(() =>
    this.copy.lightbox.counter
      .replace('{i}', String(this.index() + 1))
      .replace('{n}', String(this.shots().length)),
  );
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly doc = inject(DOCUMENT);
  private opener: HTMLElement | null = null;
  private touchX: number | null = null;

  protected open(i: number, e: Event): void {
    this.opener = e.currentTarget as HTMLElement;
    this.index.set(i);
    this.dialog()?.nativeElement.showModal();
    this.doc.documentElement.classList.add('is-locked');
  }

  protected close(): void {
    this.dialog()?.nativeElement.close();
  }

  /** <dialog> "close" (Esc, the button, or close()): unlock and give focus back. */
  protected closed(): void {
    this.doc.documentElement.classList.remove('is-locked');
    this.opener?.focus();
  }

  protected go(by: 1 | -1): void {
    this.index.update((i) => step(i, this.shots().length, by));
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key === 'ArrowRight') this.go(1);
    else if (e.key === 'ArrowLeft') this.go(-1);
    else if (e.key === 'Tab') {
      const items = [
        ...(this.dialog()?.nativeElement.querySelectorAll<HTMLElement>('button') ?? []),
      ];
      const i = trapIndex(
        items.indexOf(this.doc.activeElement as HTMLElement),
        items.length,
        e.shiftKey,
      );
      items[i]?.focus();
    } else return;
    e.preventDefault();
  }

  /** A click on the backdrop (the dialog box itself, outside the figure) closes. */
  protected backdrop(e: MouseEvent): void {
    if (e.target === this.dialog()?.nativeElement) this.close();
  }

  protected touchStart(e: TouchEvent): void {
    this.touchX = e.touches[0]?.clientX ?? null;
  }

  protected touchEnd(e: TouchEvent): void {
    const end = e.changedTouches[0]?.clientX;
    if (this.touchX !== null && end !== undefined && Math.abs(end - this.touchX) > SWIPE)
      this.go(end < this.touchX ? 1 : -1);
    this.touchX = null;
  }
}
