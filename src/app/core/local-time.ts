/** Newer ICU puts U+202F (or U+00A0) before AM/PM; the page uses a plain space. */
const ICU_SPACES = new RegExp(`[${String.fromCharCode(0x202f, 0x00a0)}]`, 'g');

export function normaliseSpaces(text: string): string {
  return text.replace(ICU_SPACES, ' ');
}

/** "11:28 PM" in `timeZone` (FR-20). */
export function formatLocalTime(date: Date, timeZone: string): string {
  return normaliseSpaces(
    new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date),
  );
}

/** Milliseconds until the next minute boundary (the clock ticks exactly when the minute changes). */
export function msToNextMinute(now: number): number {
  return 60_000 - (now % 60_000);
}
