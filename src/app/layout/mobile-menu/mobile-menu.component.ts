import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { NAV } from '@content/notes';
import { SITE } from '@content/site.config';
import { ICON } from '@shared/icons/icons';
import { TrackDirective } from '@shared/directives/track.directive';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Next focus index when tabbing inside a trap of `count` items. */
export function trapIndex(current: number, count: number, back: boolean): number {
  if (count === 0) return -1;
  if (current < 0) return back ? count - 1 : 0;
  return (current + (back ? -1 : 1) + count) % count;
}

/** FR-3 mobile menu: modal dialog, Esc / close / link tap closes, focus trapped and restored, body locked. */
@Component({
  selector: 'pf-mobile-menu',
  imports: [TrackDirective],
  templateUrl: './mobile-menu.component.html',
  styleUrl: './mobile-menu.component.scss',
  host: { '(keydown)': 'onKeydown($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MobileMenuComponent {
  readonly open = input(false);
  readonly closed = output<void>();
  readonly toggleTheme = output<MouseEvent>();
  protected readonly profile = PROFILE;
  protected readonly nav = NAV;
  protected readonly site = SITE;
  protected readonly icon = ICON;
  private readonly doc = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const d = this.dialog().nativeElement;
      const root = this.doc.documentElement;
      if (this.open() && !d.open) {
        d.showModal();
        root.classList.add('is-locked');
        d.querySelector<HTMLElement>('.mm__close')?.focus();
      } else if (!this.open() && d.open) {
        d.close();
        root.classList.remove('is-locked');
      }
    });
  }

  protected close(): void {
    this.closed.emit();
  }

  protected onCancel(e: Event): void {
    e.preventDefault();
    this.close();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Tab') return;
    const items = [...this.dialog().nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const i = trapIndex(
      items.indexOf(this.doc.activeElement as HTMLElement),
      items.length,
      e.shiftKey,
    );
    e.preventDefault();
    items[i]?.focus();
  }
}
