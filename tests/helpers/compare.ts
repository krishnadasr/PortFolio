import type { Page } from '@playwright/test';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { padPng } from './png';

export interface DiffResult {
  ratio: number;
  diff: PNG;
  sideBySide: PNG;
}

/** Pixel diff (pixelmatch, threshold 0.1). Images of different size are padded; padding counts as diff. */
export function diffPngs(a: PNG, b: PNG, threshold = 0.1): DiffResult {
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const pa = a.width === width && a.height === height ? a : padPng(a, width, height);
  const pb = b.width === width && b.height === height ? b : padPng(b, width, height);
  const diff = new PNG({ width, height });
  const bad = pixelmatch(pa.data, pb.data, diff.data, width, height, { threshold });
  const gap = 16;
  const sideBySide = new PNG({ width: width * 3 + gap * 2, height });
  sideBySide.data.fill(255);
  PNG.bitblt(pa, sideBySide, 0, 0, width, height, 0, 0);
  PNG.bitblt(pb, sideBySide, 0, 0, width, height, width + gap, 0);
  PNG.bitblt(diff, sideBySide, 0, 0, width, height, (width + gap) * 2, 0);
  return { ratio: bad / (width * height), diff, sideBySide };
}

/** Text to match in the reference and the build; a pair when a frozen value differs (e.g. 0.7 s vs 0.6 s). */
export type Match = string | [ref: string, site: string];

export interface StyleSample {
  text: string;
  found: boolean;
  props: Record<string, string>;
}

export const STYLE_PROPS = [
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'color',
  'background-color',
  'border-top-left-radius',
  'height',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'x',
  'y',
] as const;

const PX_PROPS = new Set([
  'font-size',
  'line-height',
  'letter-spacing',
  'border-top-left-radius',
  'height',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'x',
  'y',
]);

/**
 * Computed styles of the deepest element whose visible text equals each target, inside the given
 * section. x / y are relative to the section box.
 */
export async function sampleStyles(
  page: Page,
  sectionSelector: string,
  texts: string[],
): Promise<StyleSample[]> {
  return page.evaluate(
    ({ sel, texts, props }) => {
      const norm = (s: string) => s.replace(/\s+/g, ' ').trim();
      const section = document.querySelector(sel);
      if (!section) return texts.map((text) => ({ text, found: false, props: {} }));
      const sbox = section.getBoundingClientRect();
      const all = [section, ...section.querySelectorAll('*')].filter(
        (e): e is HTMLElement => e instanceof HTMLElement && e.checkVisibility(),
      );
      return texts.map((text) => {
        // "@selector" targets an element without text (e.g. the decorative footer wordmark).
        const hits = text.startsWith('@')
          ? all.filter((e) => e.matches(text.slice(1)))
          : all.filter((e) => norm(e.innerText) === norm(text));
        const el = hits.find((h) => !hits.some((o) => o !== h && h.contains(o)));
        if (!el) return { text, found: false, props: {} };
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const out: Record<string, string> = {};
        for (const p of props) {
          if (p === 'x') out[p] = `${r.left - sbox.left}px`;
          else if (p === 'y') out[p] = `${r.top - sbox.top}px`;
          else if (p === 'height') out[p] = `${r.height}px`;
          else out[p] = cs.getPropertyValue(p);
        }
        return { text, found: true, props: out };
      });
    },
    { sel: sectionSelector, texts, props: [...STYLE_PROPS] },
  );
}

/** Style-parity mismatches (CLAUDE.md §9.5): ±1 px for sizes, exact for colours and weights. */
export function styleMismatches(ref: StyleSample[], site: StyleSample[]): string[] {
  const out: string[] = [];
  ref.forEach((r, i) => {
    const s = site[i];
    if (!r.found) {
      out.push(`"${r.text}": not found in the reference`);
      return;
    }
    if (!s?.found) {
      out.push(`"${s?.text ?? r.text}": not found in the build`);
      return;
    }
    for (const p of STYLE_PROPS) {
      const a = r.props[p] ?? '';
      const b = s.props[p] ?? '';
      if (a === b) continue;
      if (PX_PROPS.has(p)) {
        const na = parseFloat(a);
        const nb = parseFloat(b);
        if (Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= 1) continue;
      }
      out.push(`"${r.text}" ${p}: board ${a} vs build ${b}`);
    }
  });
  return out;
}
