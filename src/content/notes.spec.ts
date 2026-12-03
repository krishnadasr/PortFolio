import { HAS_NOTES, NAV, NOTES, noteBySlug, noteMeta } from './notes';
import { PROFILE } from './profile';

describe('notes content', () => {
  it('formats the board meta line', () => {
    expect(noteMeta('2026-11-28', 5)).toBe('28 NOV 2026 · 5 MIN');
    expect(noteMeta('2026-01-05', 1)).toBe('5 JAN 2026 · 1 MIN');
  });

  it('shows the Notes nav link only when a note is published (rule 6)', () => {
    expect(HAS_NOTES).toBe(NOTES.length > 0);
    expect(NAV.some((n) => n.id === 'notes')).toBe(HAS_NOTES);
    expect(NAV.filter((n) => n.id !== 'notes')).toEqual(
      PROFILE.nav.filter((n) => n.id !== 'notes'),
    );
  });

  it('finds notes by slug', () => {
    expect(noteBySlug('nope')).toBeUndefined();
    for (const n of NOTES) expect(noteBySlug(n.slug)).toBe(n);
  });
});
