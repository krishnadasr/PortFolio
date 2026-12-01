import { TestBed } from '@angular/core/testing';
import { FooterComponent } from './footer.component';

describe('FooterComponent', () => {
  afterEach(() => vi.useRealTimers());

  it('prints the current year', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
    const f = TestBed.createComponent(FooterComponent);
    await f.whenStable();
    expect(f.nativeElement.textContent).toContain('© 2026');
  });

  it('back to top scrolls up and focuses main', async () => {
    const main = document.createElement('main');
    main.id = 'main';
    main.tabIndex = -1;
    document.body.appendChild(main);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const f = TestBed.createComponent(FooterComponent);
    await f.whenStable();
    const link = [...f.nativeElement.querySelectorAll('a')].find((a) =>
      /Back to top/.test(a.textContent ?? ''),
    ) as HTMLAnchorElement;
    link.click();
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    expect(document.activeElement).toBe(main);
    main.remove();
  });
});
