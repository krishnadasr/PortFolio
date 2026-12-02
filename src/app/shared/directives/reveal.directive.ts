import {
  Directive,
  ElementRef,
  booleanAttribute,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { MotionService, REVEAL } from '@core/motion/motion.service';

/**
 * Section reveal (ANIM-3). The prerendered HTML is fully visible; once motion is ready the client
 * hides only what is still below the viewport and fades it in at 20 % in view. With
 * `pfRevealStagger` the element's children reveal one after another (80 ms).
 */
@Directive({ selector: '[pfReveal]' })
export class RevealDirective {
  readonly pfRevealStagger = input(false, { transform: booleanAttribute });
  private done = false;

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const motion = inject(MotionService);
    effect(() => {
      if (!motion.ready() || this.done) return;
      this.done = true;
      untracked(() => {
        const group = this.pfRevealStagger();
        const targets = group
          ? [...el.children].filter((c): c is HTMLElement => c instanceof HTMLElement)
          : [el];
        motion.reveal(el, targets, group ? REVEAL.stagger : 0);
      });
    });
  }
}
