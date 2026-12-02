import { ChangeDetectionStrategy, Component, ElementRef, inject } from '@angular/core';
import { PROFILE } from '@content/profile';
import { pauseOffscreen } from '@shared/offscreen/offscreen';

/**
 * Skills marquee (FR-46): the list twice, 45 s linear loop, paused on hover and off-screen. The first
 * copy is a labelled list; the second copy only closes the loop and is aria-hidden. Desktop and
 * tablet only (the HomeMobile board has no marquee). Static first copy under reduced motion.
 */
@Component({
  selector: 'pf-marquee',
  templateUrl: './marquee.component.html',
  styleUrl: './marquee.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MarqueeComponent {
  protected readonly marquee = PROFILE.marquee;

  constructor() {
    pauseOffscreen(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
  }
}
