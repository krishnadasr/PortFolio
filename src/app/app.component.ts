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
  constructor() {
    const motion = inject(MotionService);
    afterNextRender(() => motion.start());
  }
}
