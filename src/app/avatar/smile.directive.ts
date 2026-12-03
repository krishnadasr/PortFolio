import { Directive, inject } from '@angular/core';
import { AvatarMoodService } from './avatar-mood.service';

/** On a "Hire me" CTA: the avatar smiles while it is hovered or focused (FR-43). */
@Directive({
  selector: '[pfSmile]',
  host: {
    '(mouseenter)': 'mood.smile.set(true)',
    '(focus)': 'mood.smile.set(true)',
    '(mouseleave)': 'mood.smile.set(false)',
    '(blur)': 'mood.smile.set(false)',
  },
})
export class SmileDirective {
  protected readonly mood = inject(AvatarMoodService);
}
