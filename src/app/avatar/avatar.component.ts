import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { Theme } from '@core/theme.service';

export type AvatarState = 'idle' | 'wave' | 'smile';

/**
 * Code-drawn avatar from the board SVG (owner decision 2026-12-01, not Rive).
 * One API (`state`, `theme`, `lookAt`) so a Rive file can replace it later.
 * Week 1: static SVG + CSS blink / wave / float. `state` and `lookAt` are wired in Week 4.
 */
@Component({
  selector: 'pf-avatar',
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-theme]': 'theme()', '[attr.data-state]': 'state()' },
})
export class AvatarComponent {
  /** Expression; no-op until Week 4. */
  readonly state = input<AvatarState>('idle');
  /** Force a theme; null follows the page theme (CSS, so prerendered HTML is right for both). */
  readonly theme = input<Theme | null>(null);
  /** Point the eyes look toward (viewport px); no-op until Week 4. */
  readonly lookAt = input<{ x: number; y: number } | null>(null);
  readonly labelDark = input.required<string>();
  readonly labelLight = input.required<string>();
}
