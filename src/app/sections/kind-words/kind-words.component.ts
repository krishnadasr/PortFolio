import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Testimonial } from '@content/types';
import { RevealDirective } from '@shared/directives/reveal.directive';

/**
 * 04 Kind words (FR-48). The home page renders this only when at least one testimonial exists
 * (rule 6); logos only when at least one logo exists. Mobile shows the first quote, as drawn.
 */
@Component({
  selector: 'pf-kind-words',
  imports: [RevealDirective],
  templateUrl: './kind-words.component.html',
  styleUrl: './kind-words.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KindWordsComponent {
  protected readonly copy = PROFILE.kindWords;
  /** Overridable for tests. */
  readonly testimonials = input<Testimonial[]>(PROFILE.testimonials);
  readonly logos = input<string[]>(PROFILE.logos);
}
