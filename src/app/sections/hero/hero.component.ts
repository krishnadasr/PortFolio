import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { AvatarComponent } from '../../avatar/avatar.component';
import { MagneticDirective } from '@shared/directives/magnetic.directive';
import { pauseOffscreen } from '@shared/offscreen/offscreen';
import { SpeedProofComponent } from './speed-proof.component';
import { SmileDirective } from '../../avatar/smile.directive';
import { TrackDirective } from '@shared/directives/track.directive';

/** Hero (FR-5–9, 34, ANIM-1, 4, 6). Never deferred: it is the first screen. */
@Component({
  selector: 'pf-hero',
  imports: [
    AvatarComponent,
    MagneticDirective,
    SmileDirective,
    SpeedProofComponent,
    TrackDirective,
  ],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroComponent {
  protected readonly profile = PROFILE;
  protected readonly site = SITE;
  protected readonly chips = PROFILE.chips.filter((c) => c.show);

  constructor() {
    // Ambient loops (pulse, float, blink, wave) pause while the hero is off-screen.
    pauseOffscreen(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
  }
}
