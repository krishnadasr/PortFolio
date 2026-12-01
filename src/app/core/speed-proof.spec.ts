import { formatLoadTime, readLoadTime } from './speed-proof';

describe('formatLoadTime', () => {
  it.each([
    [640, '0.6 s'],
    [649, '0.6 s'],
    [650, '0.7 s'],
    [999.9, '1.0 s'],
    [1250, '1.3 s'],
    [1949, '1.9 s'],
    [50, '0.1 s'],
    [30000, '30.0 s'],
  ])('%s ms → %s', (ms, expected) => expect(formatLoadTime(ms)).toBe(expected));

  it.each([30001, 0, -5, NaN, Infinity])('%s → null (pill hidden)', (ms) =>
    expect(formatLoadTime(ms)).toBeNull(),
  );
});

describe('readLoadTime', () => {
  const perf = (entry: Partial<PerformanceNavigationTiming> | undefined) => ({
    getEntriesByType: () => (entry ? [entry as PerformanceEntry] : []),
  });
  it('uses loadEventEnd − startTime', () => {
    expect(
      readLoadTime(perf({ startTime: 0, loadEventEnd: 612, domContentLoadedEventEnd: 300 })),
    ).toBe(612);
  });
  it('falls back to domContentLoadedEventEnd', () => {
    expect(
      readLoadTime(perf({ startTime: 0, loadEventEnd: 0, domContentLoadedEventEnd: 300 })),
    ).toBe(300);
  });
  it('is NaN without a navigation entry or timings', () => {
    expect(readLoadTime(perf(undefined))).toBeNaN();
    expect(readLoadTime(undefined)).toBeNaN();
    expect(
      readLoadTime(perf({ startTime: 0, loadEventEnd: 0, domContentLoadedEventEnd: 0 })),
    ).toBeNaN();
  });
});
