import { ChangeDetectionStrategy, Component, afterNextRender, inject } from '@angular/core';
import { MotionService } from '@core/motion/motion.service';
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
    afterNextRender(() => motion.start());
  }
}
