import type { Project, Shot } from '@content/types';

/** Seconds → "0:08" (board format for video lengths and the live play time). */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** One frame of the list preview's cursor follow (FR-35, motion spec: lerp 0.15). */
export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** The per-frame factor `t` (defined at 60 fps) for a frame that took `ms`: same speed at any rate. */
export function frameFactor(t: number, ms: number): number {
  return 1 - (1 - t) ** (Math.min(ms, 100) / (1000 / 60));
}

/** `srcset` for a Shot in one format (files `<src>-800|1600.<ext>`). */
export function srcset(shot: Shot, ext: 'avif' | 'webp'): string {
  return [800, 1600].map((w) => `${shot.src}-${w}.${ext} ${w}w`).join(', ');
}

/** Stack line for the featured card and the meta grid. */
export function stackLine(p: Pick<Project, 'stack' | 'stackShort'>): string {
  return p.stackShort ?? p.stack.slice(0, 3).join(' · ');
}

/** Proof badges (FR-42): only measured values; LIGHTHOUSE is the amber one. */
export function proofBadges(
  m: Project['metrics'],
  which: 'card' | 'page',
): { text: string; acc: boolean }[] {
  const out: { text: string; acc: boolean }[] = [];
  if (m.lighthouse !== undefined) out.push({ text: `LIGHTHOUSE ${m.lighthouse}`, acc: true });
  if (m.lcp) out.push({ text: `LCP ${m.lcp}`, acc: false });
  if (which === 'page') {
    if (m.cls) out.push({ text: `CLS ${m.cls}`, acc: false });
    if (m.a11y !== undefined) out.push({ text: `A11Y ${m.a11y}`, acc: false });
  } else if (m.proof) out.push({ text: m.proof, acc: false });
  return out;
}
