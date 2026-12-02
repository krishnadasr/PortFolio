import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Stat } from '@content/types';
import { RevealDirective } from '@shared/directives/reveal.directive';
import { RecruitersComponent } from '../recruiters/recruiters.component';

/**
 * 01 About + stats (FR-10, FR-11). On mobile (HomeMobile board) the How I work compact list and the
 * For recruiters card live inside this section.
 */
@Component({
  selector: 'pf-about',
  imports: [RevealDirective, RecruitersComponent],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutComponent {
  protected readonly about = PROFILE.about;
  protected readonly steps = PROFILE.steps;
  protected readonly howIWork = PROFILE.howIWork;
  /** Overridable for tests; a stat without a value is not rendered (rule 6). */
  readonly stats = input<Stat[]>(PROFILE.about.stats);
  protected readonly shown = computed(() => this.stats().filter((s) => s.value !== null));
}
