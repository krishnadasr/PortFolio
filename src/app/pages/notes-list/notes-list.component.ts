import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { SeoService } from '@core/seo.service';
import { CtaBandComponent } from '@shared/cta-band/cta-band.component';
import { NotesComponent } from '../../sections/notes/notes.component';

/**
 * /notes (FR-47): no board, composed from approved parts like /work (week-4 DECISIONS): the Notes
 * section head with an h1, every published note as a card (newest first), the CTA band.
 */
@Component({
  selector: 'pf-notes-list',
  imports: [NotesComponent, CtaBandComponent],
  template: `<pf-notes [page]="true" /><pf-cta-band />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotesListComponent {
  constructor() {
    inject(SeoService).set({
      title: `Notes — ${SITE.name}`,
      description: PROFILE.notes.pageDescription,
      path: '/notes',
      feed: '/notes/rss.xml',
    });
  }
}
