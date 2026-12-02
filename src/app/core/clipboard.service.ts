import { DOCUMENT, Injectable, inject } from '@angular/core';

/**
 * Copy text (FR-37; reused by Contact and ⌘K). Clipboard API first, then select-and-copy on a
 * temporary textarea. Resolves false when both fail, so the caller can show the text instead.
 */
@Injectable({ providedIn: 'root' })
export class ClipboardService {
  private readonly doc = inject(DOCUMENT);

  async copy(text: string): Promise<boolean> {
    const clipboard = this.doc.defaultView?.navigator.clipboard;
    if (clipboard?.writeText) {
      try {
        await clipboard.writeText(text);
        return true;
      } catch {
        // permission denied or insecure context: try the fallback
      }
    }
    return this.fallback(text);
  }

  private fallback(text: string): boolean {
    const ta = this.doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    this.doc.body.appendChild(ta);
    ta.select();
    try {
      return this.doc.execCommand('copy');
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
}
