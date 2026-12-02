import { TestBed } from '@angular/core/testing';
import { ClipboardService } from './clipboard.service';

describe('ClipboardService', () => {
  const nav = window.navigator as { clipboard?: unknown };
  const original = nav.clipboard;
  afterEach(() => {
    Object.defineProperty(nav, 'clipboard', { value: original, configurable: true });
    vi.restoreAllMocks();
  });
  const setClipboard = (value: unknown) =>
    Object.defineProperty(nav, 'clipboard', { value, configurable: true });
  const exec = (impl: () => boolean) => {
    const doc = document as Document & { execCommand: (c: string) => boolean };
    doc.execCommand ??= () => false;
    return vi.spyOn(doc, 'execCommand').mockImplementation(impl);
  };

  it('uses the Clipboard API', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    expect(await TestBed.inject(ClipboardService).copy('a@b')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('a@b');
  });

  it('falls back to select-and-copy when the API is missing or refuses', async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) });
    const spy = exec(() => true);
    expect(await TestBed.inject(ClipboardService).copy('a@b')).toBe(true);
    expect(spy).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('reports failure when both fail', async () => {
    setClipboard(undefined);
    exec(() => false);
    expect(await TestBed.inject(ClipboardService).copy('a@b')).toBe(false);
    exec(() => {
      throw new Error('nope');
    });
    expect(await TestBed.inject(ClipboardService).copy('a@b')).toBe(false);
  });
});
