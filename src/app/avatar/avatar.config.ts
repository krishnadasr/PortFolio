/**
 * The avatar's likeness as data (WEEK-4-PLAN Task 5): when the owner's reference photo arrives,
 * likeness is a change here, not in the drawing code. Colours become CSS custom properties on the
 * avatar host (the `--av-*` tokens in _tokens.scss are the same values, as fallbacks).
 * Geometry is in the board SVG's units (viewBox 0 0 320 340).
 */
export interface AvatarConfig {
  skin: string;
  neck: string;
  hair: { color: string; path: string };
  /** Drawn only in the confused pose (404). */
  brows: { left: string; right: string };
  /** Dark theme: clear frames; light theme: sunglasses (FR-36). `radius` rounds the lenses. */
  glasses: { frameRadius: number; sunglassesRadius: number };
  /** Null: none (board). A path, filled with the hair colour. */
  facialHair: string | null;
  shirt: { dark: string; light: string };
  collar: { dark: string; light: string };
  mouth: string;
}

export const AVATAR: AvatarConfig = {
  skin: '#e7c4a0',
  neck: '#d9b38c',
  hair: {
    color: '#17171c',
    path: 'M94 146c-4-60 34-84 70-84 40 0 70 26 64 84-10-30-36-44-66-42-32 2-56 14-68 42z',
  },
  brows: { left: 'M116 124q17-12 34-4', right: 'M170 116q17-4 34 6' },
  glasses: { frameRadius: 10, sunglassesRadius: 12 },
  facialHair: null,
  shirt: { dark: '#26262d', light: '#f5b544' },
  collar: { dark: '#f5b544', light: '#1a1204' },
  mouth: '#8a5a3c',
};

/** Mouth paths per expression and variant (dark board / light board). */
export const MOUTH = {
  dark: { idle: 'M142 188q18 14 36 0', smile: 'M136 184q24 26 48 0' },
  light: { idle: 'M140 186q20 18 40 0', smile: 'M136 184q24 26 48 0' },
  confused: 'M146 192q7-6 14 0t14 0',
} as const;
