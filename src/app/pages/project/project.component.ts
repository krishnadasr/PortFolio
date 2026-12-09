import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { PROFILE } from '@content/profile';
import { TYPE_LABEL, projectBySlug } from '@content/projects';
import { SITE } from '@content/site.config';
import type { Project } from '@content/types';
import { proofBadges, stackLine } from '@core/media';
import { SeoService, absoluteUrl } from '@core/seo.service';
import { AnalyticsService } from '@core/analytics.service';
import { CtaBandComponent } from '@shared/cta-band/cta-band.component';
import { GalleryComponent } from './gallery.component';
import { WalkthroughComponent } from './walkthrough.component';

/** CreativeWork JSON-LD for a project page (SEO-n). */
export function projectJsonLd(p: Project): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: p.title,
    description: p.summary,
    url: absoluteUrl(`/work/${p.slug}`),
    genre: TYPE_LABEL[p.type].name,
    ...(typeof p.year === 'number' ? { dateCreated: String(p.year) } : {}),
    keywords: p.stack.join(', '),
    creator: { '@type': 'Person', name: SITE.name, url: absoluteUrl('/') },
    ...(p.links.live ? { sameAs: p.links.live } : {}),
  };
}

/**
 * Project page (FR-29–33, FR-42), from ProjectPage.dc.html. Shell: the global header and the slim
 * footer (CLAUDE.md §7). Every block whose data is missing is left out (rule 6).
 */
@Component({
  selector: 'pf-project',
  imports: [CtaBandComponent, GalleryComponent, WalkthroughComponent],
  templateUrl: './project.component.html',
  styleUrl: './project.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProjectComponent {
  /** Referenced eagerly: the gallery's @defer block gets no lazy chunk (DECISIONS week-3 #3). */
  static readonly eager = [GalleryComponent];
  protected readonly copy = PROFILE.work;
  protected readonly label = TYPE_LABEL;
  protected readonly stackLine = stackLine;
  private readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('slug') ?? '')),
    { initialValue: '' },
  );
  protected readonly project = computed(() => projectBySlug(this.slug()));
  protected readonly badges = computed(() => {
    const p = this.project();
    return p ? proofBadges(p.metrics, 'page') : [];
  });
  protected readonly prev = computed(() => projectBySlug(this.project()?.prev ?? ''));
  protected readonly next = computed(() => projectBySlug(this.project()?.next ?? ''));

  constructor() {
    // One count per page shown (also when prev/next swaps the slug in place). Browser only.
    const analytics = inject(AnalyticsService);
    effect(() => {
      if (this.project()) untracked(() => analytics.track('project_view'));
    });
    const seo = inject(SeoService);
    const p = this.project();
    if (p)
      seo.set({
        title: `${p.title} — ${SITE.name}`,
        description: p.summary,
        path: `/work/${p.slug}`,
        jsonLd: [projectJsonLd(p)],
      });
  }
}
