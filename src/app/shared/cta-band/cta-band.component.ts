import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PROFILE } from '@content/profile';

/** ProjectPage board: "Need something / like this?" band (FR-42), also closes /work. */
@Component({
  selector: 'pf-cta-band',
  template: `
    <section class="cta" aria-labelledby="cta-title">
      <div class="cta__inner">
        <h2 id="cta-title" class="cta__title">{{ copy.heading[0] }}<br />{{ copy.heading[1] }}</h2>
        <a class="cta__btn" href="/#contact">{{ copy.button }}</a>
      </div>
    </section>
  `,
  styleUrl: './cta-band.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CtaBandComponent {
  protected readonly copy = PROFILE.work.cta;
}
