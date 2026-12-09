import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { noteBySlug, noteMeta } from '@content/notes';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import type { Note, NoteBodies } from '@content/types';
import { SeoService, absoluteUrl } from '@core/seo.service';
import { AnalyticsService } from '@core/analytics.service';
import { CtaBandComponent } from '@shared/cta-band/cta-band.component';
import bodies from '../../../generated/note-bodies.json';

/** BlogPosting JSON-LD for a note page (SEO-n). */
export function noteJsonLd(n: Note): object {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: n.title,
    description: n.summary,
    datePublished: n.date,
    url: absoluteUrl(`/notes/${n.slug}`),
    mainEntityOfPage: absoluteUrl(`/notes/${n.slug}`),
    image: absoluteUrl(`/og/notes/${n.slug}.png`),
    timeRequired: `PT${n.readingMinutes}M`,
    ...(n.tags.length ? { keywords: n.tags.join(', ') } : {}),
    author: { '@type': 'Person', name: SITE.name, url: absoluteUrl('/') },
  };
}

/**
 * Note page (FR-47). No board: composed from approved parts (week-4 DECISIONS): the ProjectPage
 * intro (back link, meta line, h1, summary), a ~680 px reading column, prev/next cards, the CTA band
 * and the slim footer. Code is highlighted at build time; no client JS reads the body.
 */
@Component({
  selector: 'pf-note',
  imports: [CtaBandComponent],
  templateUrl: './note.component.html',
  styleUrls: ['../project/project.component.scss', './note.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoteComponent {
  protected readonly copy = PROFILE.notes;
  protected readonly meta = noteMeta;
  private readonly slug = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((p) => p.get('slug') ?? '')),
    { initialValue: '' },
  );
  protected readonly note = computed(() => noteBySlug(this.slug()));
  // Build-time HTML from content/notes (repo-authored, rendered by scripts/notes.ts): trusted, and
  // the sanitizer would strip shiki's per-token theme variables.
  private readonly sanitizer = inject(DomSanitizer);
  protected readonly html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml((bodies as NoteBodies)[this.slug()] ?? ''),
  );
  protected readonly newer = computed(() => noteBySlug(this.note()?.newer ?? ''));
  protected readonly older = computed(() => noteBySlug(this.note()?.older ?? ''));

  constructor() {
    // One count per page shown (also when prev/next swaps the slug in place). Browser only.
    const analytics = inject(AnalyticsService);
    effect(() => {
      if (this.note()) untracked(() => analytics.track('note_view'));
    });
    const n = this.note();
    if (n)
      inject(SeoService).set({
        title: `${n.title} — ${SITE.name}`,
        description: n.summary,
        path: `/notes/${n.slug}`,
        jsonLd: [noteJsonLd(n)],
        feed: '/notes/rss.xml',
      });
  }
}
