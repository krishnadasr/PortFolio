import { TestBed } from '@angular/core/testing';
import { CommandMenuService } from './command-menu.service';

describe('CommandMenuService', () => {
  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  });

  it('⌘K / Ctrl+K opens the menu once, mounted on <body>, and focuses its input', async () => {
    const menu = TestBed.inject(CommandMenuService);
    const off = menu.listen();
    const e = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true });
    document.dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
    await vi.waitFor(() =>
      expect(document.querySelector('pf-command-menu dialog[open]')).not.toBeNull(),
    );
    expect(document.activeElement?.classList.contains('cm__input')).toBe(true);
    await menu.open();
    expect(document.querySelectorAll('pf-command-menu')).toHaveLength(1);
    off();
    const again = new KeyboardEvent('keydown', { key: 'k', metaKey: true, cancelable: true });
    document.dispatchEvent(again);
    expect(again.defaultPrevented).toBe(false);
  });

  it('ignores plain K and Alt+Ctrl+K', () => {
    const menu = TestBed.inject(CommandMenuService);
    const open = vi.spyOn(menu, 'open').mockResolvedValue();
    const off = menu.listen();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, altKey: true }));
    expect(open).not.toHaveBeenCalled();
    off();
  });

  it('prefetch warms the chunk once on idle', async () => {
    const menu = TestBed.inject(CommandMenuService);
    menu.prefetch();
    menu.prefetch();
    await vi.waitFor(() =>
      expect((menu as unknown as { loading?: unknown }).loading).toBeDefined(),
    );
  });
});
