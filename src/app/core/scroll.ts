/** FR-2: header switches to its scrolled state after 80 px. */
export const SCROLLED_AT = 80;

export function isScrolled(y: number): boolean {
  return y >= SCROLLED_AT;
}

export interface SectionBox {
  id: string;
  top: number;
  bottom: number;
}

/** Scroll-spy activation line, as a fraction of the viewport height. */
export const SPY_LINE = 0.35;

/** The section crossing the activation line, or null (e.g. while the hero is in view). */
export function activeSection(
  sections: readonly SectionBox[],
  viewportHeight: number,
): string | null {
  const line = viewportHeight * SPY_LINE;
  let active: string | null = null;
  for (const s of sections) {
    if (s.top <= line && s.bottom > line) active = s.id;
  }
  return active;
}
