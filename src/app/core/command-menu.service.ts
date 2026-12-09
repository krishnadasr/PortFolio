import {
  ApplicationRef,
  DOCUMENT,
  type ComponentRef,
  EnvironmentInjector,
  Injectable,
  createComponent,
  inject,
} from '@angular/core';
import type { CommandMenuComponent } from '../layout/command-menu/command-menu.component';
import { AnalyticsService } from './analytics.service';

/** The menu chunk: never in the initial bundle (FR-39, rule 3). */
export const loadCommandMenu = () =>
  import('../layout/command-menu/command-menu.component').then((m) => m.CommandMenuComponent);

/**
 * Opens the ⌘K menu: ⌘K / Ctrl+K anywhere, the header Search button and the footer hint. The
 * component is imported on first open (prefetched on idle once the Search button is hovered or
 * focused), mounted on <body> once, then reused.
 */
@Injectable({ providedIn: 'root' })
export class CommandMenuService {
  private readonly doc = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(EnvironmentInjector);
  private readonly analytics = inject(AnalyticsService);
  private loading: Promise<typeof CommandMenuComponent> | undefined;
  private ref: ComponentRef<CommandMenuComponent> | undefined;

  private load(): Promise<typeof CommandMenuComponent> {
    this.loading ??= loadCommandMenu();
    return this.loading;
  }

  /** Warm the chunk when the browser is idle (hover/focus on Search). */
  prefetch(): void {
    if (this.loading) return;
    const win = this.doc.defaultView;
    if (!win) return;
    if ('requestIdleCallback' in win) win.requestIdleCallback(() => void this.load());
    else setTimeout(() => void this.load(), 1);
  }

  async open(opener: Element | null = this.doc.activeElement): Promise<void> {
    this.analytics.track('cmdk_open');
    const cmp = await this.load();
    if (!this.ref) {
      this.ref = createComponent(cmp, { environmentInjector: this.injector });
      this.appRef.attachView(this.ref.hostView);
      this.doc.body.appendChild(this.ref.location.nativeElement as HTMLElement);
    }
    this.ref.instance.show(opener instanceof HTMLElement ? opener : null);
  }

  /** ⌘K / Ctrl+K anywhere (browser only; call from afterNextRender). */
  listen(): () => void {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        void this.open();
      }
    };
    this.doc.addEventListener('keydown', onKey);
    return () => this.doc.removeEventListener('keydown', onKey);
  }
}
