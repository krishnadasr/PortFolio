import { TestBed } from '@angular/core/testing';
import { HeaderComponent } from './header.component';
import { ThemeService } from '@core/theme.service';
import { HAS_NOTES } from '@content/notes';
import { CommandMenuService } from '@core/command-menu.service';

describe('HeaderComponent', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  it('renders nav from content and opens the command menu from Search', async () => {
    const f = TestBed.createComponent(HeaderComponent);
    const menu = TestBed.inject(CommandMenuService);
    const open = vi.spyOn(menu, 'open').mockResolvedValue();
    const prefetch = vi.spyOn(menu, 'prefetch').mockImplementation(() => undefined);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect([...el.querySelectorAll('.hdr__link')].map((a) => a.textContent?.trim())).toEqual(
      // Rule 6: "Notes" only once a note is published.
      ['About', 'Work', 'Services', ...(HAS_NOTES ? ['Notes'] : []), 'Contact'],
    );
    const search = el.querySelector('.hdr__search') as HTMLButtonElement;
    search.dispatchEvent(new MouseEvent('mouseenter'));
    expect(prefetch).toHaveBeenCalled();
    search.click();
    expect(open).toHaveBeenCalledWith(search);
  });

  it('toggles the theme from the toggle centre and opens/closes the menu', async () => {
    const f = TestBed.createComponent(HeaderComponent);
    const theme = TestBed.inject(ThemeService);
    const toggle = vi.spyOn(theme, 'toggle').mockImplementation(() => undefined);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    (el.querySelector('.hdr__theme') as HTMLButtonElement).click();
    expect(toggle).toHaveBeenCalledWith(expect.any(Number), expect.any(Number));
    const burger = el.querySelector('.hdr__burger') as HTMLButtonElement;
    burger.click();
    await f.whenStable();
    expect(burger.getAttribute('aria-expanded')).toBe('true');
    // jsdom applies the desktop `display: none` (it ignores @media), so it refuses real focus on the
    // hamburger; assert the focus request here, and real focus in tests/e2e/shell.spec.ts.
    const focus = vi.spyOn(burger, 'focus');
    (el.querySelector('.mm__close') as HTMLButtonElement).click();
    await f.whenStable();
    expect(burger.getAttribute('aria-expanded')).toBe('false');
    expect(focus).toHaveBeenCalledTimes(1);
  });
});
