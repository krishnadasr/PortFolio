import { TestBed } from '@angular/core/testing';
import { MobileMenuComponent, trapIndex } from './mobile-menu.component';

describe('trapIndex', () => {
  it('wraps forward and backward', () => {
    expect(trapIndex(2, 3, false)).toBe(0);
    expect(trapIndex(0, 3, true)).toBe(2);
    expect(trapIndex(1, 3, false)).toBe(2);
  });
  it('enters the trap when focus is outside', () => {
    expect(trapIndex(-1, 3, false)).toBe(0);
    expect(trapIndex(-1, 3, true)).toBe(2);
    expect(trapIndex(-1, 0, false)).toBe(-1);
  });
});

describe('MobileMenuComponent', () => {
  beforeAll(() => {
    // jsdom has no modal dialog support.
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  it('opens, locks the page, traps Tab, and emits closed on Esc', async () => {
    const f = TestBed.createComponent(MobileMenuComponent);
    const closed = vi.fn();
    f.componentInstance.closed.subscribe(closed);
    f.componentRef.setInput('open', true);
    await f.whenStable();
    const dialog = f.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(document.documentElement.classList.contains('is-locked')).toBe(true);
    const focusables = dialog.querySelectorAll<HTMLElement>('a[href], button');
    focusables[focusables.length - 1]?.focus();
    f.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(document.activeElement).toBe(focusables[0]);
    f.nativeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
    );
    expect(document.activeElement).toBe(focusables[focusables.length - 1]);
    f.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(closed).toHaveBeenCalledTimes(1);
    f.componentRef.setInput('open', false);
    await f.whenStable();
    expect(dialog.open).toBe(false);
    expect(document.documentElement.classList.contains('is-locked')).toBe(false);
  });

  it('closes on link tap', async () => {
    const f = TestBed.createComponent(MobileMenuComponent);
    const closed = vi.fn();
    f.componentInstance.closed.subscribe(closed);
    await f.whenStable();
    const link = f.nativeElement.querySelector('.mm__link') as HTMLAnchorElement;
    link.addEventListener('click', (e) => e.preventDefault());
    link.click();
    expect(closed).toHaveBeenCalled();
  });
});
