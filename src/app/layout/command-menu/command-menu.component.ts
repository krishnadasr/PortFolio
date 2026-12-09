import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { NAV, NOTES } from '@content/notes';
import { PROFILE } from '@content/profile';
import { PROJECTS } from '@content/projects';
import { SITE } from '@content/site.config';
import { ClipboardService } from '@core/clipboard.service';
import { AnalyticsService } from '@core/analytics.service';
import { ThemeService } from '@core/theme.service';
import { GROUP_ORDER, buildCommands, filterCommands, step, type Command } from './commands';

/** Second key of a "G …" shortcut must follow within this time. */
export const CHORD_MS = 1200;

/**
 * ⌘K command menu (FR-39), lazy: CommandMenuService imports it on first open. A native modal
 * <dialog> (focus trap, Esc, inert page) holding a combobox + listbox. Shortcuts T, G C, G W act
 * only while the input is empty, and only as capitals, so typing never triggers them (WCAG 2.1.4).
 */
@Component({
  selector: 'pf-command-menu',
  templateUrl: './command-menu.component.html',
  styleUrl: './command-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CommandMenuComponent {
  protected readonly copy = PROFILE.commandMenu;
  private readonly theme = inject(ThemeService);
  private readonly clipboard = inject(ClipboardService);
  private readonly analytics = inject(AnalyticsService);
  private readonly doc = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  protected readonly query = signal('');
  protected readonly index = signal(0);
  protected readonly announce = signal('');
  private readonly commands = computed(() =>
    buildCommands({
      copy: this.copy,
      theme: this.theme.theme(),
      nav: NAV,
      projects: PROJECTS,
      notes: NOTES,
      links: {
        github: SITE.githubUrl,
        linkedin: SITE.linkedinUrl,
        cal: SITE.calLink,
        resume: SITE.resumeUrl,
      },
    }),
  );
  protected readonly results = computed(() => filterCommands(this.commands(), this.query()));
  protected readonly groups = computed(() =>
    GROUP_ORDER.map((g) => ({ g, items: this.results().filter((c) => c.group === g) })).filter(
      (x) => x.items.length,
    ),
  );
  protected readonly active = computed(() => this.results()[this.index()]);
  protected readonly empty = computed(() =>
    this.copy.noResults.replace('{q}', this.query().trim()),
  );
  private opener: HTMLElement | null = null;
  private chord = 0;

  show(opener: HTMLElement | null): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) return;
    this.opener = opener;
    this.query.set('');
    this.index.set(0);
    this.input().nativeElement.value = '';
    dialog.showModal();
    this.doc.documentElement.classList.add('is-locked');
    this.input().nativeElement.focus();
  }

  close(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) dialog.close();
  }

  /** <dialog> close (Esc, a command, a click outside): unlock the page, focus back on the opener. */
  protected closed(): void {
    this.doc.documentElement.classList.remove('is-locked');
    this.opener?.focus();
  }

  protected typed(value: string): void {
    this.query.set(value);
    this.index.set(0);
  }

  /** The dialog fills the viewport; a click on it (not on the panel) is a click outside. */
  protected backdrop(e: MouseEvent): void {
    if (e.target === this.dialog().nativeElement) this.close();
  }

  protected key(e: KeyboardEvent): void {
    const n = this.results().length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.index.update((i) => step(i, e.key === 'ArrowDown' ? 1 : -1, n));
      this.scrollActive();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const c = this.active();
      if (c) void this.run(c);
      return;
    }
    if (this.query() || e.metaKey || e.ctrlKey || e.altKey) return;
    // Shortcuts: empty input, capital letters only.
    const now = Date.now();
    const go = (id: string) => this.commands().find((c) => c.id === id);
    let hit: Command | undefined;
    if (e.key === 'T') hit = go('theme');
    else if (e.key === 'G') this.chord = now;
    else if (now - this.chord < CHORD_MS && (e.key === 'C' || e.key === 'W'))
      hit = go(e.key === 'C' ? 'go-contact' : 'go-work');
    if (e.key === 'G' || hit) e.preventDefault();
    if (hit) {
      this.chord = 0;
      void this.run(hit);
    }
  }

  protected point(i: number): void {
    this.index.set(i);
  }

  protected indexOf(c: Command): number {
    return this.results().indexOf(c);
  }

  protected async run(c: Command): Promise<void> {
    const r = c.run;
    if (r.kind === 'theme') {
      this.close();
      // Next frame: starting the theme's View Transition while the modal dialog leaves the top
      // layer crashed WebKit (2 in 10 runs, week-4 DECISIONS #59).
      const win = this.doc.defaultView;
      if (win) win.requestAnimationFrame(() => this.theme.toggle());
      else this.theme.toggle();
      return;
    }
    if (r.kind === 'copy-email') {
      this.analytics.track('copy_email');
      const ok = await this.clipboard.copy(SITE.email);
      this.announce.set(ok ? this.copy.copied : SITE.email);
      this.close();
      return;
    }
    if (c.id === 'book') this.analytics.track('book_call_click');
    if (c.id === 'resume') this.analytics.track('resume_download');
    this.close();
    // A real link, so the site's own link handling (same-page anchors, Lenis) applies.
    const a = this.doc.createElement('a');
    a.href = r.href;
    if (r.external) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
    if (r.download) a.download = '';
    this.doc.body.appendChild(a);
    a.click();
    a.remove();
  }

  private scrollActive(): void {
    const id = this.active()?.id;
    queueMicrotask(() => this.doc.getElementById(`cm-${id}`)?.scrollIntoView({ block: 'nearest' }));
  }
}
