import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  afterNextRender,
  inject,
  signal,
} from '@angular/core';
import { PROFILE } from '@content/profile';
import { formatLoadTime, readLoadTime } from '@core/speed-proof';
import { ICON } from '@shared/icons/icons';

/**
 * FR-34 speed proof. Prerendered with `visibility: hidden` (space reserved, no CLS),
 * revealed once the real load time is read after `load`. Stays hidden when it cannot be measured.
 */
@Component({
  selector: 'pf-speed-proof',
  templateUrl: './speed-proof.component.html',
  styleUrl: './speed-proof.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpeedProofComponent {
  protected readonly copy = PROFILE.speedProof;
  protected readonly icon = ICON;
  protected readonly value = signal<string | null>(null);

  constructor() {
    const doc = inject(DOCUMENT);
    afterNextRender(() => {
      const win = doc.defaultView;
      if (!win) return;
      // loadEventEnd is only set after the load handlers finish, so read on the next task.
      const read = () =>
        win.setTimeout(() => this.value.set(formatLoadTime(readLoadTime(win.performance))));
      if (doc.readyState === 'complete') read();
      else win.addEventListener('load', read, { once: true });
    });
  }
}
