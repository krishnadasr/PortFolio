// Contact form rules (FR-17–19), shared by the form (browser) and the Pages Function (server), so
// both validate the same way. Plain TypeScript: no Angular, no DOM, no Node APIs.

/** "I'm looking for" values, in board order. Labels live in PROFILE.contact.lookingFor. */
export const LOOKING_FOR = ['website', 'web-app', 'landing-page', 'hire'] as const;
export type LookingFor = (typeof LOOKING_FOR)[number];

export const LIMITS = {
  name: { min: 2, max: 80 },
  message: { min: 20, max: 2000 },
  budget: { max: 60 },
} as const;

/**
 * Sample addresses drawn on the boards (input placeholder, StyleGuide error). Not the site's
 * domain, which lives only in SITE; kept out of PROFILE, whose test bans domain-like copy.
 */
export const SAMPLE_EMAIL = { placeholder: 'you@company.com', hint: 'name@example.com' } as const;

/** Submissions sooner than this after the form rendered are treated as bots. */
export const MIN_FILL_MS = 3000;

export interface ContactInput {
  name: string;
  email: string;
  type: string;
  budget: string;
  message: string;
}

export type ContactField = 'name' | 'email' | 'type' | 'message' | 'budget';
export type ContactError = 'required' | 'short' | 'long' | 'format';
export type ContactErrors = Partial<Record<ContactField, ContactError>>;

/** Field order on the form: the first invalid one gets focus. */
export const FIELD_ORDER: readonly ContactField[] = ['name', 'email', 'type', 'budget', 'message'];

// One "@", something before it, a dot in the domain with something on each side, no spaces.
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

const length = (v: string, min: number, max: number): ContactError | undefined =>
  !v ? 'required' : v.length < min ? 'short' : v.length > max ? 'long' : undefined;

/** Trimmed copy of the input; the budget is dropped for a full-time hire (the field is hidden). */
export function normalise(input: Partial<ContactInput>): ContactInput {
  const type = (input.type ?? '').trim();
  return {
    name: (input.name ?? '').trim(),
    email: (input.email ?? '').trim(),
    type,
    budget: type === 'hire' ? '' : (input.budget ?? '').trim(),
    message: (input.message ?? '').trim(),
  };
}

export function validateContact(raw: Partial<ContactInput>): ContactErrors {
  const v = normalise(raw);
  const errors: ContactErrors = {};
  const name = length(v.name, LIMITS.name.min, LIMITS.name.max);
  if (name) errors.name = name;
  if (!v.email) errors.email = 'required';
  else if (v.email.length > 254 || !EMAIL.test(v.email)) errors.email = 'format';
  if (!v.type) errors.type = 'required';
  else if (!(LOOKING_FOR as readonly string[]).includes(v.type)) errors.type = 'format';
  if (v.budget.length > LIMITS.budget.max) errors.budget = 'long';
  const message = length(v.message, LIMITS.message.min, LIMITS.message.max);
  if (message) errors.message = message;
  return errors;
}
