import { TestBed } from '@angular/core/testing';
import { SITE } from '@content/site.config';
import { ClipboardService } from '@core/clipboard.service';
import { COPIED_MS, RecruitersComponent } from './recruiters.component';

async function render(copyResult: boolean, compact = false) {
  const copy = vi.fn().mockResolvedValue(copyResult);
  TestBed.configureTestingModule({
    providers: [{ provide: ClipboardService, useValue: { copy } }],
  });
  const f = TestBed.createComponent(RecruitersComponent);
  f.componentRef.setInput('compact', compact);
  await f.whenStable();
  return { f, el: f.nativeElement as HTMLElement, copy };
}

describe('RecruitersComponent', () => {
  afterEach(() => vi.useRealTimers());

  it('renders the four facts and the resume download', async () => {
    const { el } = await render(true);
    expect(el.querySelectorAll('dt')).toHaveLength(4);
    const resume = el.querySelector<HTMLAnchorElement>('a[download]');
    expect(resume?.getAttribute('href')).toBe(SITE.resumeUrl);
  });

  it('copies the email, shows "Copied ✓" + announcement for 2 s', async () => {
    const { f, el, copy } = await render(true);
    const button = el.querySelector('button') as HTMLButtonElement;
    // Only the label timer is faked; change detection is driven by hand.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    button.click();
    expect(copy).toHaveBeenCalledWith(SITE.email);
    await Promise.resolve();
    await Promise.resolve();
    f.detectChanges();
    expect(button.textContent?.trim()).toBe('Copied ✓');
    expect(el.querySelector('[aria-live]')?.textContent?.trim()).toBe('Email copied');
    vi.advanceTimersByTime(COPIED_MS - 1);
    f.detectChanges();
    expect(button.textContent?.trim()).toBe('Copied ✓');
    vi.advanceTimersByTime(1);
    f.detectChanges();
    expect(button.textContent?.trim()).toBe('Copy email');
    expect(el.querySelector('[aria-live]')?.textContent?.trim()).toBe('');
  });

  it('shows the email as text when copying fails', async () => {
    const { f, el } = await render(false);
    (el.querySelector('button') as HTMLButtonElement).click();
    await f.whenStable();
    await f.whenStable();
    expect(el.querySelector('.rec__email')?.textContent).toBe(SITE.email);
  });

  it('compact (mobile) card: short facts, resume only, no Copy email', async () => {
    const { el } = await render(true, true);
    expect(el.querySelector('button')).toBeNull();
    expect(el.textContent).toContain('[Angular role]');
    expect(el.textContent).toContain('STACK');
  });
});
