/** FR-34: format a measured load time; null hides the pill (out of range or not a number). */
export function formatLoadTime(ms: number): string | null {
  if (!Number.isFinite(ms) || ms <= 0 || ms > 30000) return null;
  return `${(Math.round(ms / 100) / 10).toFixed(1)} s`;
}

/** Load time of the navigation entry: loadEventEnd − startTime, else domContentLoadedEventEnd. */
export function readLoadTime(perf: Pick<Performance, 'getEntriesByType'> | undefined): number {
  const nav = perf?.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!nav) return NaN;
  if (nav.loadEventEnd > 0) return nav.loadEventEnd - nav.startTime;
  if (nav.domContentLoadedEventEnd > 0) return nav.domContentLoadedEventEnd - nav.startTime;
  return NaN;
}
