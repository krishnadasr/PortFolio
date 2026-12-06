import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { PROJECTS, TYPE_LABEL } from '@content/projects';
import type { Project, ProjectType } from '@content/types';
import { proofBadges, stackLine } from '@core/media';
import { replayStrandedEvents } from '@core/hydration-replay';
import { FrameComponent } from '@shared/frame/frame.component';
import { RevealDirective } from '@shared/directives/reveal.directive';
import { WorkPreviewComponent } from './work-preview.component';

export type WorkView = 'list' | 'grid';
export type WorkFilter = ProjectType | 'all';
export const VIEW_KEY = 'work-view';
/** HomeMobile: 3 cards, then "Load more" adds 3. */
export const PAGE_SIZE = 3;
/** Mock text-bar widths, as the HomeMobile cards vary them. */
export const BARS = ['62%', '50%', '70%'] as const;

/** Featured first (if it matches), then the others by `order` (FR-25, FR-26). */
export function filterProjects(
  projects: Project[],
  filter: WorkFilter,
): { featured: Project | null; rest: Project[] } {
  const match = (p: Project) => filter === 'all' || p.type === filter;
  const featured = projects.find((p) => p.featured && match(p)) ?? null;
  return { featured, rest: projects.filter((p) => !p.featured && match(p)) };
}

/**
 * 02 Selected work (FR-24–27, FR-35, FR-42) on home, and the body of /work (`page`). Desktop: header
 * row with filters and the Grid/List toggle, featured card, List (rows + floating preview) or Grid.
 * Below 1024 px and on touch: cards only (HomeMobile); home shows 3 and "Load more".
 * Both views are server-rendered; the saved view applies before first paint (`data-work-view` on
 * <html>, set by the inline script in index.html), so the choice never shifts the layout.
 */
@Component({
  selector: 'pf-work',
  imports: [FrameComponent, RevealDirective, WorkPreviewComponent],
  templateUrl: './work.component.html',
  styleUrl: './work.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkComponent {
  /** /work: h1 and every project shown (no Load more, no "View all"). */
  readonly page = input(false);
  /** Overridable for tests. */
  readonly projects = input<Project[]>(PROJECTS);

  protected readonly copy = PROFILE.work;
  protected readonly label = TYPE_LABEL;
  protected readonly types = Object.keys(TYPE_LABEL) as ProjectType[];
  protected readonly bar = (i: number): string => BARS[i % BARS.length] ?? BARS[0];
  protected readonly num = (i: number): string => String(i + 1).padStart(2, '0');
  protected readonly stackLine = stackLine;
  protected readonly badges = (p: Project) => proofBadges(p.metrics, 'card');
  protected readonly filter = signal<WorkFilter>('all');
  protected readonly view = signal<WorkView>('list');
  protected readonly limit = signal(PAGE_SIZE);
  protected readonly announce = signal('');
  protected readonly active = signal<Project | null>(null);

  protected readonly shown = computed(() => filterProjects(this.projects(), this.filter()));
  /** HomeMobile cards: featured first, then the rest. */
  protected readonly cards = computed(() => {
    const { featured, rest } = this.shown();
    return featured ? [featured, ...rest] : rest;
  });
  protected readonly more = computed(() => !this.page() && this.cards().length > this.limit());
  protected readonly empty = computed(() => this.cards().length === 0);

  private readonly doc = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly preview = viewChild(WorkPreviewComponent);

  constructor() {
    afterNextRender(() => {
      const saved = this.storage()?.getItem(VIEW_KEY);
      if (saved === 'grid' || saved === 'list') this.view.set(saved);
    });
    // After the saved view is restored, so a click made before hydration wins.
    replayStrandedEvents(this.host);
  }

  protected setFilter(f: WorkFilter): void {
    this.filter.set(f);
    this.limit.set(PAGE_SIZE);
    const n = this.cards().length;
    this.announce.set(this.copy.count.replace('{n}', String(n)));
  }

  protected setView(v: WorkView): void {
    this.view.set(v);
    this.doc.documentElement.setAttribute('data-work-view', v);
    try {
      this.storage()?.setItem(VIEW_KEY, v);
    } catch {
      /* storage blocked: the choice lasts for this page only */
    }
  }

  /** Reveal 3 more cards and move focus to the first new one (the button may disappear). */
  protected loadMore(): void {
    const first = this.limit();
    this.limit.update((l) => l + PAGE_SIZE);
    afterNextRender(() => this.host.querySelectorAll<HTMLElement>('.card__link')[first]?.focus(), {
      injector: this.injector,
    });
  }

  protected meta(p: Project, featured: boolean): string {
    return `${featured ? `${this.copy.featured} · ` : ''}${TYPE_LABEL[p.type].tag} · ${p.year}`;
  }

  protected rowEnter(p: Project, e: PointerEvent): void {
    if (e.pointerType !== 'mouse') return;
    this.active.set(p);
    this.preview()?.show(e);
  }

  private storage(): Storage | null {
    try {
      return this.doc.defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  }
}
