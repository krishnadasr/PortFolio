import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  DestroyRef,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { SITE } from '@content/site.config';
import { AvatarComponent } from '../../avatar/avatar.component';
import { MagneticDirective } from '@shared/directives/magnetic.directive';
import { SpeedProofComponent } from './speed-proof.component';

/** Hero (FR-5–9, 34, ANIM-1, 4, 6). Never deferred: it is the first screen. */
@Component({
  selector: 'pf-hero',
  imports: [AvatarComponent, MagneticDirective, SpeedProofComponent],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeroComponent {
  protected readonly profile = PROFILE;
  protected readonly site = SITE;
  protected readonly chips = PROFILE.chips.filter((c) => c.show);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Ambient loops (pulse, float, blink, wave) pause while the hero is off-screen.
    afterNextRender(() => {
      const IO = host.ownerDocument.defaultView?.IntersectionObserver;
      if (!IO) return;
      const io = new IO(([entry]) => host.classList.toggle('is-offscreen', !entry?.isIntersecting));
      io.observe(host);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
}
