import type { Page } from '@playwright/test';

export interface GuardOptions {
  /** Touch project: buttons and nav links must be ≥ 44×44 px. */
  touch: boolean;
}

/**
 * Layout guards (CLAUDE.md §9.1), run in the page. Returns readable violations; empty = pass.
 * Designed exceptions: `data-overlap-ok` (overlapping text) and `data-clip-ok` (clipped text).
 */
export async function layoutViolations(page: Page, opts: GuardOptions): Promise<string[]> {
  return page.evaluate(guardsInPage, opts);
}

function guardsInPage(opts: GuardOptions): string[] {
  const out: string[] = [];
  // clientWidth, not innerWidth: on touch emulation innerWidth grows to fit overflowing content.
  const vw = document.documentElement.clientWidth;
  const describe = (el: Element) => {
    const cls =
      typeof el.className === 'string' && el.className
        ? `.${el.className.trim().split(/\s+/).join('.')}`
        : '';
    const text = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 30);
    return `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${cls}>${text ? ` "${text}"` : ''}`;
  };
  const visible = (el: Element) =>
    el.checkVisibility({
      opacityProperty: true,
      visibilityProperty: true,
      contentVisibilityAuto: true,
    });

  // 1. Horizontal overflow.
  const sw = document.documentElement.scrollWidth;
  if (sw > vw) out.push(`horizontal overflow: scrollWidth ${sw} > viewport ${vw}`);

  // Collect visible text runs.
  interface Run {
    el: Element;
    rects: DOMRect[];
  }
  const runs: Run[] = [];
  // An open modal dialog covers the page and makes it inert: only its own text is on screen.
  const scope = document.querySelector('dialog:modal') ?? document.body;
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || !n.textContent?.trim() || !visible(el)) continue;
    if (el.closest('script, style, noscript, template')) continue;
    const range = document.createRange();
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
    if (rects.length) runs.push({ el, rects });
  }

  // 2. Overlapping text (> 2 px both ways) between different elements.
  for (let i = 0; i < runs.length; i++) {
    for (let j = i + 1; j < runs.length; j++) {
      const a = runs[i];
      const b = runs[j];
      if (!a || !b || a.el === b.el) continue;
      if (a.el.closest('[data-overlap-ok]') || b.el.closest('[data-overlap-ok]')) continue;
      const hit = a.rects.some((ra) =>
        b.rects.some(
          (rb) =>
            Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left) > 2 &&
            Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top) > 2,
        ),
      );
      if (hit) out.push(`overlapping text: ${describe(a.el)} and ${describe(b.el)}`);
    }
  }

  // 3. Clipped text.
  const textHolders = new Set<Element>();
  for (const r of runs)
    for (let e: Element | null = r.el; e; e = e.parentElement) textHolders.add(e);
  for (const el of textHolders) {
    if (el === document.documentElement || el === document.body) continue;
    const cs = getComputedStyle(el);
    const clips = /hidden|clip/.test(cs.overflowX + cs.overflowY) || cs.textOverflow === 'ellipsis';
    if (!clips || el.closest('[data-clip-ok]')) continue;
    if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
      out.push(
        `clipped text: ${describe(el)} (${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight})`,
      );
  }

  // 4. Text inside the viewport (horizontally) and inside its section.
  for (const r of runs) {
    const box = r.el.closest('section, header, footer, main, dialog')?.getBoundingClientRect();
    for (const rect of r.rects) {
      if (rect.left < -1 || rect.right > vw + 1) {
        out.push(
          `text outside viewport: ${describe(r.el)} (${Math.round(rect.left)}–${Math.round(rect.right)})`,
        );
        break;
      }
      if (
        box &&
        !r.el.closest('[data-overlap-ok]') &&
        (rect.left < box.left - 1 ||
          rect.right > box.right + 1 ||
          rect.top < box.top - 1 ||
          rect.bottom > box.bottom + 1)
      ) {
        out.push(`text outside its section: ${describe(r.el)}`);
        break;
      }
    }
  }

  // 5. Target sizes: buttons and nav links ≥ 44×44 on touch; inline links ≥ 24×24 (WCAG 2.5.8).
  for (const el of scope.querySelectorAll<HTMLElement>('a[href], button, [role="button"]')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const big = el.matches('button, [role="button"], nav a, a.btn-p, a.glass');
    const min = opts.touch && big ? 44 : 24;
    if (r.width < min - 0.5 || r.height < min - 0.5)
      out.push(
        `small target: ${describe(el)} is ${r.width.toFixed(0)}×${r.height.toFixed(0)}, needs ${min}×${min}`,
      );
  }

  // 6. Media without intrinsic size (CLS).
  for (const el of document.querySelectorAll('img, video')) {
    const hasAttrs = el.hasAttribute('width') && el.hasAttribute('height');
    if (!hasAttrs && getComputedStyle(el).aspectRatio === 'auto')
      out.push(`media without width/height or aspect-ratio: ${describe(el)}`);
  }

  return out;
}
