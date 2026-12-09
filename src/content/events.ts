/**
 * Conversion events (CONV-2, CONV-3): the only names the client sends and the only names
 * functions/api/event.ts accepts. Anonymous counts, no personal data (docs/ANALYTICS.md).
 */
export const EVENTS = [
  'hire_me_click',
  'im_hiring_click',
  'book_call_click',
  'copy_email',
  'contact_submit_success',
  'contact_submit_error',
  'resume_download',
  'project_view',
  'peek_play',
  'walkthrough_play',
  'cmdk_open',
  'note_view',
] as const;

export type EventName = (typeof EVENTS)[number];

export const isEventName = (v: unknown): v is EventName =>
  typeof v === 'string' && (EVENTS as readonly string[]).includes(v);

/** Same-site paths only, short: `/work/my-shop`. */
export const isEventPath = (v: unknown): v is string =>
  typeof v === 'string' && /^\/[\w\-./#]{0,199}$/.test(v);
