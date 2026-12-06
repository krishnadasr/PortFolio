import { formatLocalTime, msToNextMinute, normaliseSpaces } from './local-time';

describe('local time (Asia/Kolkata)', () => {
  it.each([
    ['2026-12-01T17:58:00Z', '11:28 PM'],
    ['2026-12-01T18:35:00Z', '12:05 AM'],
    ['2026-12-02T06:30:00Z', '12:00 PM'],
    ['2026-12-01T18:29:59Z', '11:59 PM'],
  ])('%s → %s', (iso, text) => expect(formatLocalTime(new Date(iso), 'Asia/Kolkata')).toBe(text));

  it('normalises the narrow no-break space (and NBSP) newer ICU inserts', () => {
    expect(normaliseSpaces(`11:28${String.fromCharCode(0x202f)}PM`)).toBe('11:28 PM');
    expect(normaliseSpaces(`11:28${String.fromCharCode(0x00a0)}PM`)).toBe('11:28 PM');
  });

  it('schedules the next tick on the minute boundary', () => {
    expect(msToNextMinute(Date.parse('2026-12-01T17:58:42.500Z'))).toBe(17_500);
    expect(msToNextMinute(Date.parse('2026-12-01T17:58:00.000Z'))).toBe(60_000);
  });
});
