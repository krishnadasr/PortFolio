import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  inject,
  signal,
  viewChild,
  ElementRef,
  Injector,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { NAV } from '@content/notes';
import { SITE } from '@content/site.config';
import { ThemeService } from '@core/theme.service';
import { CommandMenuService } from '@core/command-menu.service';
import { SmileDirective } from '../../avatar/smile.directive';
import { TrackDirective } from '@shared/directives/track.directive';
import { ScrollStateService } from '@core/scroll-state.service';
import { ICON } from '@shared/icons/icons';
import { MobileMenuComponent } from '../mobile-menu/mobile-menu.component';

@Component({
  selector: 'pf-header',
  imports: [MobileMenuComponent, SmileDirective, TrackDirective],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  protected readonly profile = PROFILE;
  protected readonly nav = NAV;
  protected readonly site = SITE;
  protected readonly icon = ICON;
  protected readonly theme = inject(ThemeService);
  protected readonly scroll = inject(ScrollStateService);
  protected readonly menuOpen = signal(false);
  private readonly burger = viewChild<ElementRef<HTMLButtonElement>>('burger');

  /** ⌘K menu (lazy); Search hover/focus prefetches its chunk on idle. */
  protected readonly commandMenu = inject(CommandMenuService);

  constructor() {
    afterNextRender(() => this.scroll.track(this.nav.map((n) => n.id)));
  }

  protected toggleTheme(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    const r = target?.getBoundingClientRect();
    this.theme.toggle(r ? r.left + r.width / 2 : undefined, r ? r.top + r.height / 2 : undefined);
  }

  private readonly injector = inject(Injector);

  /** Focus returns to the hamburger once the dialog has closed (dialog.close() moves focus itself). */
  protected closeMenu(): void {
    this.menuOpen.set(false);
    afterNextRender(() => this.burger()?.nativeElement.focus({ preventScroll: true }), {
      injector: this.injector,
    });
  }
}
