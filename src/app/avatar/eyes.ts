/** Pupils move at most this far inside the eye shapes (SVG units). */
export const PUPIL_MAX = 3;
/** Pointer distance (px) that maps to one SVG unit of pupil travel. */
export const PUPIL_SCALE = 40;
/** Easing per frame toward the target (motion spec: lerp 0.15). */
export const EYE_LERP = 0.15;

export const clampPupil = (v: number, max = PUPIL_MAX): number => Math.max(-max, Math.min(max, v));

/** Where the pupils should sit for a pointer at (px, py), given the avatar's box. */
export function pupilTarget(
  px: number,
  py: number,
  box: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height * 0.45; // eye line
  return { x: clampPupil((px - cx) / PUPIL_SCALE), y: clampPupil((py - cy) / PUPIL_SCALE) };
}

export const lerp = (a: number, b: number, t = EYE_LERP): number => a + (b - a) * t;

/** Head turn toward the active section's heading: −1 left, 1 right, 0 straight (within 40 px). */
export function lookSide(headingX: number, avatarX: number): -1 | 0 | 1 {
  const d = headingX - avatarX;
  return Math.abs(d) < 40 ? 0 : d < 0 ? -1 : 1;
}
