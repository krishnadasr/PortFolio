/** How I work (FR-12): fill of the progress bar for the active step (1-based). */
export function stepProgress(active: number, total = 5): string {
  const n = Math.min(Math.max(active, 0), total);
  return `${(n / total) * 100}%`;
}

/** "STEP 2 OF 5 · LIGHTS UP AS YOU SCROLL" */
export function stepLabel(active: number, total: number, hint: string): string {
  return `STEP ${active} OF ${total} · ${hint}`;
}
