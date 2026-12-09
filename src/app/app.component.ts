import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  afterNextRender,
  inject,
  isDevMode,
} from '@angular/core';
import { MotionService } from '@core/motion/motion.service';
import { CommandMenuService } from '@core/command-menu.service';
import { greet } from '@core/greeting';
import { AnalyticsService } from '@core/analytics.service';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './layout/header/header.component';
import { FooterComponent } from './layout/footer/footer.component';

@Component({
  selector: 'pf-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  /** Eager: the deferred footer hydrates synchronously, so no click is lost (DECISIONS week-3 #3). */
  static readonly eager = [FooterComponent];
  constructor() {
    const motion = inject(MotionService);
    const menu = inject(CommandMenuService);
    const destroyRef = inject(DestroyRef);
    const analytics = inject(AnalyticsService);
    afterNextRender(() => {
      motion.start();
      destroyRef.onDestroy(menu.listen());
      analytics.loadBeacon(); // CONV-2: cookie-free, after idle, only with a token
      // FR-44: production only, after idle; afterNextRender never runs during SSR.
      if (!isDevMode()) {
        if ('requestIdleCallback' in window) window.requestIdleCallback(() => greet());
        else setTimeout(() => greet(), 1);
      }
    });
  }
}
