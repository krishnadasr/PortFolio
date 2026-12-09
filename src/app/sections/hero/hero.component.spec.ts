import { TestBed } from '@angular/core/testing';
import { PROFILE } from '@content/profile';
import { HeroComponent } from './hero.component';

describe('HeroComponent', () => {
  it('renders the name, role line, CTAs and visible chips from content', async () => {
    const f = TestBed.createComponent(HeroComponent);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent?.replace(/\s+/g, ' ').trim()).toBe('[Your Name]');
    expect(el.querySelector('.hero__role')?.textContent).toContain('fast, revenue-ready websites');
    const ctas = [...el.querySelectorAll<HTMLAnchorElement>('.hero__cta')].map((a) =>
      a.getAttribute('href'),
    );
    expect(ctas).toEqual(['#contact', '#recruiters']);
    expect(el.querySelectorAll('.hero__chip')).toHaveLength(
      PROFILE.chips.filter((c) => c.show).length,
    );
    expect(el.querySelector('pf-avatar img')?.getAttribute('alt')).toBe(PROFILE.avatarLabel);
  });

  it('keeps the speed proof hidden until a load time is measured', async () => {
    const f = TestBed.createComponent(HeroComponent);
    await f.whenStable();
    expect(f.nativeElement.querySelector('.proof')?.classList.contains('is-ready')).toBe(false);
  });
});
