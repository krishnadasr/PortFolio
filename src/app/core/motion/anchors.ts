/** Gap between the header pill and a section heading after anchor navigation. */
export const ANCHOR_GAP = 24;

/** The id a link points to when it targets the current page (`#about`, `/#about`), else null. */
export function samePageHash(href: string, current: string): string | null {
  try {
    const url = new URL(href, current);
    const here = new URL(current);
    if (url.origin !== here.origin || url.pathname !== here.pathname || url.hash.length < 2)
      return null;
    return decodeURIComponent(url.hash.slice(1));
  } catch {
    return null;
  }
}

const visible = (el: Element) => el.getClientRects().length > 0;

/**
 * The visible element for an anchor id. Mobile and desktop layouts render some blocks twice (the
 * recruiters card lives inside About on mobile); the mobile copy carries `data-anchor="<id>"`.
 */
export function anchorTarget(doc: Document, id: string): HTMLElement | null {
  const all = [
    doc.getElementById(id),
    ...doc.querySelectorAll<HTMLElement>(`[data-anchor="${CSS.escape(id)}"]`),
  ];
  return all.find((el): el is HTMLElement => !!el && visible(el)) ?? null;
}

/** The section heading that receives focus (made programmatically focusable), else the section. */
export function focusTarget(section: HTMLElement): HTMLElement {
  const heading = [...section.querySelectorAll<HTMLElement>('h2, h3')].find(visible);
  const el = heading ?? section;
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  return el;
}

/** Scroll offset: the sticky header's bottom edge once stuck (its `top` + height) plus the gap. */
export function scrollOffset(doc: Document): number {
  const header = doc.querySelector('header');
  if (!header) return ANCHOR_GAP;
  const cs = doc.defaultView?.getComputedStyle(header);
  const r = header.getBoundingClientRect();
  const bottom = cs?.position === 'sticky' ? (parseFloat(cs.top) || 0) + r.height : r.bottom;
  return bottom + ANCHOR_GAP;
}

/** Document y of an element's layout box, ignoring transforms (a pending reveal shifts it 24 px). */
export function layoutTop(el: HTMLElement): number {
  let y = 0;
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null)
    y += e.offsetTop;
  return y;
}
