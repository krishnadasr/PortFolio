// content/owner.yml → src/generated/owner.ts (week-5 Task 1). The owner edits one commented YAML
// file; this validates it (errors name the field) and maps it onto the typed SITE and the owner
// part of PROFILE, so components and the content model don't change.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'zod';
import type { Owner, TextPart, Variant } from '../src/content/types';

export const OWNER_FILE = 'content/owner.yml';
export const OWNER_MODULE = 'src/generated/owner.ts';

/** `[Anything]` is a board placeholder: it passes validation and `content:check` lists it. */
export const isPlaceholder = (v: string): boolean => /\[[^\]]*\]/.test(v);

const text = z.string().trim().min(1, 'is required');
const optText = z.string().trim().optional();
const lenient = (ok: (v: string) => boolean, msg: string) =>
  text.refine((v) => isPlaceholder(v) || ok(v), msg);
const email = lenient(
  (v) => /^[^\s@[\]]+@[^\s@[\]]+\.[a-z]{2,}$/i.test(v),
  'must be a valid email',
);
const https = lenient((v) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(v), 'must be an https:// URL');
const optHttps = z.union([z.literal(''), https]).optional();
const timezone = text.refine((v) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: v });
    return true;
  } catch {
    return false;
  }
}, 'must be an IANA time zone, like Asia/Kolkata');

const schema = z.strictObject({
  name: text,
  nameLines: z.array(text).min(1),
  monogram: text.max(3, 'must be 1–3 letters'),
  city: text,
  cityShort: text,
  timezone,
  availability: z.strictObject({ desktop: text, mobile: optText }),
  roleLine: z.strictObject({ desktop: text, mobile: text }),
  bio: z.strictObject({ desktop: z.array(text).min(1), mobile: text }),
  stats: z.array(
    z.strictObject({
      value: z.union([z.string(), z.number()]).transform(String),
      plus: z.boolean().optional(),
      label: text,
      labelMobile: optText,
      desktopOnly: z.boolean().optional(),
    }),
  ),
  recruiterFacts: z.array(
    z.strictObject({ label: text, labelMobile: optText, value: text, valueMobile: optText }),
  ),
  now: z.strictObject({ building: text, learning: text, reading: text }),
  skillsStrip: z.array(text).min(1),
  skills: z.array(
    z.strictObject({
      name: text,
      nameMobile: optText,
      items: z.array(text).min(1),
      itemsMobile: z.array(text).optional(),
    }),
  ),
  services: z
    .array(
      z.strictObject({
        name: text,
        nameMobile: optText,
        outcome: text,
        includes: z.array(text).optional(),
        timeline: optText,
        price: optText,
      }),
    )
    .min(1),
  budgets: z.array(text).default([]),
  email,
  replyHours: z.union([z.string(), z.number()]).transform(String),
  calLink: https,
  links: z.strictObject({ github: https, linkedin: https, whatsapp: optHttps }),
  resume: text.regex(/^[\w.-]+\.pdf$/, 'must be a PDF file name in public/, like resume.pdf'),
  domain: lenient(
    (v) => /^(?!www\.)[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(v),
    'must be a bare domain like example.com (no https://, no www.)',
  ),
  providers: z.strictObject({
    videoHost: optHttps,
    form: text,
    analytics: text,
    turnstileSiteKey: text,
    cloudflareAnalyticsToken: z
      .string()
      .trim()
      .regex(/^([0-9a-f]{32})?$/i, 'must be the 32-character token from Cloudflare Web Analytics')
      .optional(),
  }),
  verification: z
    .strictObject({ google: optText, bing: optText })
    .default({})
    .transform((v) => pick(v)),
  testimonials: z
    .array(
      z.strictObject({
        quote: text,
        quoteMobile: optText,
        name: text,
        role: text,
        company: text,
        photo: optText,
        link: optHttps,
      }),
    )
    .default([]),
  logos: z.array(text).default([]),
});

export type OwnerYml = z.infer<typeof schema>;

const variant = (t: string, short?: string): Variant => (short ? { text: t, short } : { text: t });
const pick = <T extends object>(o: T): T =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '')) as T;

/** `*bright*`, `==amber==` and `{desktop only}` → role-line parts. */
export function roleParts(line: string): TextPart[] {
  return line
    .split(/(\*[^*]+\*|==[^=]+==|\{[^}]+\})/)
    .filter(Boolean)
    .map((s) => {
      if (s.startsWith('*')) return { text: s.slice(1, -1), tone: 'text' as const };
      if (s.startsWith('==')) return { text: s.slice(2, -2), tone: 'acc' as const };
      if (s.startsWith('{')) return { text: s.slice(1, -1), desktopOnly: true };
      return { text: s };
    });
}

/** Validated YAML → the typed module data. */
export function toOwner(y: OwnerYml): Owner {
  const h = y.replyHours;
  return {
    site: pick({
      name: y.name,
      domain: y.domain,
      city: y.city,
      cityShort: y.cityShort,
      timezone: y.timezone,
      email: y.email,
      calLink: y.calLink,
      githubUrl: y.links.github,
      linkedinUrl: y.links.linkedin,
      whatsappUrl: y.links.whatsapp,
      resumeUrl: `/${y.resume}`,
      turnstileSiteKey: y.providers.turnstileSiteKey,
      services: { form: y.providers.form, analytics: y.providers.analytics },
      analyticsToken: y.providers.cloudflareAnalyticsToken,
      videoHost: y.providers.videoHost,
      verification: Object.keys(y.verification).length ? y.verification : undefined,
    }),
    profile: {
      nameLines: y.nameLines,
      monogram: y.monogram,
      availability: variant(y.availability.desktop, y.availability.mobile),
      roleLine: roleParts(y.roleLine.desktop),
      roleLineShort: roleParts(y.roleLine.mobile),
      bio: { text: y.bio.desktop, short: y.bio.mobile },
      stats: y.stats.map((s) =>
        pick({
          value: s.value.trim() ? s.value : null,
          plus: s.plus,
          label: variant(s.label, s.labelMobile),
          desktopOnly: s.desktopOnly,
        }),
      ),
      facts: y.recruiterFacts.map((f) => ({
        k: variant(f.label, f.labelMobile),
        v: variant(f.value, f.valueMobile),
      })),
      now: y.now,
      marqueeWords: y.skillsStrip,
      skills: y.skills.map((s) => ({
        name: variant(s.name, s.nameMobile),
        items: s.items,
        short: s.itemsMobile ?? s.items,
      })),
      services: y.services.map((s, i) =>
        pick({
          n: String(i + 1).padStart(2, '0'),
          name: variant(s.name, s.nameMobile),
          line: s.outcome,
          includes: s.includes,
          timeline: s.timeline,
          price: s.price,
        }),
      ),
      budgets: y.budgets,
      reply: {
        long: `I reply within ${h} hours`,
        short: `replies in ${h} h`,
        success: `Thanks — I’ll reply within ${h} hours.`,
      },
      testimonials: y.testimonials.map((t) =>
        pick({
          quote: variant(t.quote, t.quoteMobile),
          name: t.name,
          role: t.role,
          company: t.company,
          photo: t.photo,
          link: t.link,
          source: 'real' as const,
        }),
      ),
      logos: y.logos,
    },
  };
}

const where = (path: PropertyKey[]) =>
  path.map((p, i) => (typeof p === 'number' ? `[${p}]` : `${i ? '.' : ''}${String(p)}`)).join('');

/** Parse + validate. Errors read `owner.yml: email must be a valid email`. */
export function parseOwner(
  source: string,
  file = 'owner.yml',
): { owner?: Owner; raw?: OwnerYml; errors: string[] } {
  let data: unknown;
  try {
    data = parse(source);
  } catch (e) {
    return { errors: [`${file}: not valid YAML: ${(e as Error).message.split('\n')[0]}`] };
  }
  const r = schema.safeParse(data ?? {});
  if (!r.success)
    return {
      errors: r.error.issues.map((i) => {
        const at = where(i.path);
        if (i.code === 'unrecognized_keys')
          return `${file}: ${at ? `${at}: ` : ''}unknown field ${i.keys.join(', ')}`;
        const msg = /received undefined/.test(i.message) ? 'is required' : i.message;
        return `${file}: ${at || '(file)'} ${msg}`;
      }),
    };
  return { owner: toOwner(r.data), raw: r.data, errors: [] };
}

/** The typed module `profile.ts` and `site.config.ts` re-export. */
export function ownerModule(owner: Owner): string {
  return `// Generated by \`npm run content\` from ${OWNER_FILE}. Do not edit: edit the YAML.
import type { Owner } from '../content/types';

export const OWNER: Owner = ${JSON.stringify(owner, null, 2)};
`;
}

/** Read, validate and write the module. Returns the errors (empty when written). */
export function writeOwner(file = OWNER_FILE, out = OWNER_MODULE): string[] {
  const { owner, errors } = parseOwner(readFileSync(file, 'utf8'));
  if (!owner) return errors;
  mkdirSync('src/generated', { recursive: true });
  writeFileSync(out, ownerModule(owner));
  return [];
}
