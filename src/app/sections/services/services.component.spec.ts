import { TestBed } from '@angular/core/testing';
import { PROFILE } from '@content/profile';
import { ServicesComponent } from './services.component';

async function render(services = PROFILE.services) {
  const f = TestBed.createComponent(ServicesComponent);
  f.componentRef.setInput('services', services);
  await f.whenStable();
  const el = f.nativeElement as HTMLElement;
  const buttons = () => [...el.querySelectorAll<HTMLButtonElement>('.svc__btn')];
  const expanded = () => buttons().map((b) => b.getAttribute('aria-expanded'));
  return { f, el, buttons, expanded };
}

describe('ServicesComponent accordion', () => {
  it('opens row 01 on load, one row at a time, and the open row closes again', async () => {
    const { f, buttons, expanded } = await render();
    expect(expanded()).toEqual(['true', 'false', 'false', 'false']);
    buttons()[2]?.click();
    await f.whenStable();
    expect(expanded()).toEqual(['false', 'false', 'true', 'false']);
    buttons()[2]?.click();
    await f.whenStable();
    expect(expanded()).toEqual(['false', 'false', 'false', 'false']);
  });

  it('wires buttons and regions for assistive tech', async () => {
    const { el, buttons } = await render();
    for (const b of buttons()) {
      const panel = el.querySelector(`#${b.getAttribute('aria-controls')}`);
      expect(panel?.getAttribute('role')).toBe('region');
      expect(panel?.getAttribute('aria-labelledby')).toBe(b.id);
      expect(b.closest('h3')).not.toBeNull();
    }
  });

  it('hides the STARTING FROM card without a price, and cards without data', async () => {
    const [first] = PROFILE.services;
    if (!first) throw new Error('no service');
    const { el } = await render([{ ...first, price: undefined }]);
    expect(el.textContent).not.toContain('STARTING FROM');
    expect(el.querySelectorAll('.svc__card')).toHaveLength(2);
    expect(el.querySelector('.svc__cta')).toBeNull();
    const bare = await render([{ n: '09', name: { text: 'X' }, line: 'y' }]);
    expect(bare.el.querySelector('.svc__cards')).toBeNull();
  });

  it('renders the skill groups with desktop and mobile lists', async () => {
    const { el } = await render();
    expect(el.querySelectorAll('.skill')).toHaveLength(PROFILE.skills.length);
    expect(el.textContent).toContain('Angular · TypeScript · Signals/RxJS · SCSS · HTML/CSS');
    expect(el.textContent).toContain('Angular · TypeScript · Signals · SCSS');
  });
});
