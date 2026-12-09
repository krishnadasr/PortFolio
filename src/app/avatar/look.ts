/** Head turn toward the active section's heading: −1 left, 1 right, 0 straight (within 40 px). */
export function lookSide(headingX: number, avatarX: number): -1 | 0 | 1 {
  const d = headingX - avatarX;
  return Math.abs(d) < 40 ? 0 : d < 0 ? -1 : 1;
}
