import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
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

  it('project pages get the slim footer, other pages the full one', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    const f = TestBed.createComponent(FooterComponent);
    await TestBed.inject(Router).navigateByUrl('/work/project-name');
    await f.whenStable();
    expect(f.nativeElement.querySelector('.ftr--slim')).not.toBeNull();
    await TestBed.inject(Router).navigateByUrl('/work');
    await f.whenStable();
    expect(f.nativeElement.querySelector('.ftr--slim')).toBeNull();
  });
});
