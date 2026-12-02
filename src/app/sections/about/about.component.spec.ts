import { TestBed } from '@angular/core/testing';
import { PROFILE } from '@content/profile';
import { AboutComponent } from './about.component';

describe('AboutComponent', () => {
  it('renders three stat cards (the third desktop-only) with the amber plus', async () => {
    const f = TestBed.createComponent(AboutComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const cards = [...el.querySelectorAll('.stat')];
    expect(cards).toHaveLength(3);
    expect(cards.map((c) => c.classList.contains('only-d'))).toEqual([false, false, true]);
    expect(el.querySelector('.stat__value')?.textContent).toBe('[X]+');
    expect(el.querySelector('.stat__plus')?.textContent).toBe('+');
    expect(el.querySelectorAll('.steps-m__row')).toHaveLength(5);
    expect(el.querySelector('[data-anchor="recruiters"]')).not.toBeNull();
  });

  it('hides a stat without a value (rule 6)', async () => {
    const f = TestBed.createComponent(AboutComponent);
    const [a, b, c] = PROFILE.about.stats;
    if (!a || !b || !c) throw new Error('stats');
    f.componentRef.setInput('stats', [a, { ...b, value: null }, c]);
    await f.whenStable();
    const values = [...f.nativeElement.querySelectorAll('.stat__value')].map(
      (v: Element) => v.textContent,
    );
    expect(values).toEqual(['[X]+', '[9X]']);
  });
});
