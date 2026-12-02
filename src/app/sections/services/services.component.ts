import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { PROFILE } from '@content/profile';
import type { Service } from '@content/types';
import { RevealDirective } from '@shared/directives/reveal.directive';

/**
 * 03 Services (FR-13–15, FR-40): accordion with one row open at a time (row 01 on load; the open
 * row closes on a second click), then the skill groups.
 */
@Component({
  selector: 'pf-services',
  imports: [RevealDirective],
  templateUrl: './services.component.html',
  styleUrl: './services.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServicesComponent {
  protected readonly copy = PROFILE.servicesSection;
  protected readonly skills = PROFILE.skills;
  /** Overridable for tests. */
  readonly services = input<Service[]>(PROFILE.services);
  /** Index of the open row, -1 = all closed. */
  protected readonly open = signal(0);

  protected toggle(i: number): void {
    this.open.update((o) => (o === i ? -1 : i));
  }
}
