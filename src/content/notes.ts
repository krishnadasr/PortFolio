import type { NavItem, Note } from './types';
import { PROFILE } from './profile';
import data from '../generated/notes.json';

/**
 * Published notes, newest first, from `npm run content` (scripts/notes.ts validates them). Bodies
 * live in note-bodies.json, imported only by the post page. The `fixtures` build swaps both for
 * tests/fixtures/content/notes (angular.json).
 */
export const NOTES = data as Note[];

/** Rule 6: the section, /notes, the nav link and the ⌘K entries exist only with a published note. */
export const HAS_NOTES = NOTES.length > 0;

/** Primary nav without "Notes" while there are none. */
export const NAV: NavItem[] = PROFILE.nav.filter((n) => n.id !== 'notes' || HAS_NOTES);

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "2026-11-28", 5 → "28 NOV 2026 · 5 MIN" (board meta line; no locale or time-zone dependence). */
export function noteMeta(date: string, minutes: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y} · ${minutes} MIN`;
}

export function noteBySlug(slug: string): Note | undefined {
  return NOTES.find((n) => n.slug === slug);
}
