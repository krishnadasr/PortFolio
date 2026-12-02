import { TestBed } from '@angular/core/testing';
import { HowIWorkComponent, activeStep } from './how-i-work.component';

describe('activeStep', () => {
  it('counts rows whose top crossed the middle, at least 1', () => {
    expect(activeStep([500, 600, 700], 450)).toBe(1);
    expect(activeStep([100, 300, 500], 450)).toBe(2);
    expect(activeStep([-300, -100, 100], 450)).toBe(3);
  });
});

describe('HowIWorkComponent', () => {
  it('renders five rows and the static label without scroll-driven support', async () => {
    const f = TestBed.createComponent(HowIWorkComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.hiw__row')).toHaveLength(5);
    expect(el.querySelector('.hiw__status')?.textContent?.trim()).toBe('5 STEPS');
  });
});
