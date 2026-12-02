import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { SeoService } from '@core/seo.service';
import { CtaBandComponent } from '@shared/cta-band/cta-band.component';
import { WorkComponent } from '../../sections/work/work.component';

/**
 * /work (FR-27): no board, composed from approved parts (CLAUDE.md §7, DECISIONS week-3): the Work
 * header row with an h1, filters and the Grid/List toggle, every project, the ProjectPage CTA band.
 */
@Component({
  selector: 'pf-work-list',
  imports: [WorkComponent, CtaBandComponent],
  template: `<pf-work [page]="true" /><pf-cta-band />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkListComponent {
  constructor() {
    inject(SeoService).set({
      title: `Projects — ${SITE.name}`,
      description: PROFILE.work.pageDescription,
      path: '/work',
    });
  }
}
