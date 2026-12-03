// POST /api/contact — Cloudflare Pages Function (FR-17–19). Validates with the form's own rules,
// stops bots (honeypot, 3 s minimum, Turnstile siteverify) and sends through a MailTransport.
// JSON in → JSON out (fetch from the page); a plain form POST (no JS) → 303 back to #contact.
// Setup: docs/CONTACT-SETUP.md. Secrets only in Pages environment variables, never in the client.
import {
  MIN_FILL_MS,
  normalise,
  validateContact,
  type ContactInput,
} from '../../src/content/contact-form';

export interface Env {
  TURNSTILE_SECRET?: string;
  /** `resend` (default in production) or `log` (local runs and tests). */
  MAIL_PROVIDER?: string;
  RESEND_API_KEY?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
}

export interface Mail {
  to: string;
  from: string;
  replyTo: string;
  subject: string;
  text: string;
}

export interface MailTransport {
  send(mail: Mail): Promise<void>;
}

export const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export const RESEND_API = 'https://api.resend.com/emails';

/** Prints the mail instead of sending it (`MAIL_PROVIDER=log`). */
// eslint-disable-next-line no-console -- server log of the mail (Pages Function, never shipped to browsers)
export function logTransport(sink: (line: string) => void = console.log): MailTransport {
  return {
    send: async (m) => sink(`[contact] to=${m.to} reply-to=${m.replyTo} ${m.subject}\n${m.text}`),
  };
}

export function resendTransport(apiKey: string, fetcher: typeof fetch = fetch): MailTransport {
  return {
    async send(m) {
      const res = await fetcher(RESEND_API, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: m.from,
          to: m.to,
          reply_to: m.replyTo,
          subject: m.subject,
          text: m.text,
        }),
      });
      if (!res.ok) throw new Error(`Resend ${res.status}`);
    },
  };
}

export function transportFor(env: Env, fetcher: typeof fetch = fetch): MailTransport {
  if (env.MAIL_PROVIDER === 'log') return logTransport();
  if (!env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set');
  return resendTransport(env.RESEND_API_KEY, fetcher);
}

interface Deps {
  fetch: typeof fetch;
  now: () => number;
  transport: (env: Env) => MailTransport;
}

type Body = Partial<ContactInput> & { token?: string; company?: string; t?: string };

/** Form-encoded or JSON. Desktop chips and the mobile select share `type`: the first non-empty wins. */
async function readBody(request: Request): Promise<{ body: Body; json: boolean }> {
  if ((request.headers.get('Content-Type') ?? '').includes('application/json')) {
    const data = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const body = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        typeof v === 'string' || typeof v === 'number' ? String(v) : '',
      ]),
    ) as Body;
    return { body, json: true };
  }
  const form = await request.formData().catch(() => new FormData());
  const get = (k: string) =>
    form
      .getAll(k)
      .map(String)
      .find((v) => v.trim()) ?? '';
  return {
    body: {
      name: get('name'),
      email: get('email'),
      type: get('type'),
      budget: get('budget'),
      message: get('message'),
      company: get('company'),
      t: get('t'),
      token: get('cf-turnstile-response'),
    },
    json: (request.headers.get('Accept') ?? '').includes('application/json'),
  };
}

async function turnstileOk(
  secret: string,
  token: string,
  ip: string | null,
  f: typeof fetch,
): Promise<boolean> {
  if (!token) return false;
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set('remoteip', ip);
  const res = await f(SITEVERIFY, { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as { success?: boolean };
  return data.success === true;
}

export function createHandler(deps: Partial<Deps> = {}) {
  const d: Deps = {
    fetch: deps.fetch ?? ((...a) => fetch(...a)),
    now: deps.now ?? Date.now,
    transport: deps.transport ?? ((env) => transportFor(env, d.fetch)),
  };
  return async ({ request, env }: { request: Request; env: Env }): Promise<Response> => {
    const { body, json } = await readBody(request);
    const reply = (status: number, extra: Record<string, unknown> = {}) =>
      json
        ? Response.json({ ok: status === 200, ...extra }, { status })
        : new Response(null, {
            status: 303,
            headers: { Location: status === 200 ? '/?sent=1#contact' : '/?error=1#contact' },
          });

    // Bots: honeypot filled, or sent sooner than a person could type.
    const started = /^\d+$/.test(body.t ?? '') ? Number(body.t) : NaN;
    if (body.company || !(d.now() - started >= MIN_FILL_MS)) return reply(400);
    const errors = validateContact(body);
    if (Object.keys(errors).length) return reply(400, { errors });
    const ip = request.headers.get('CF-Connecting-IP');
    if (
      !env.TURNSTILE_SECRET ||
      !(await turnstileOk(env.TURNSTILE_SECRET, body.token ?? '', ip, d.fetch))
    )
      return reply(403);

    const v = normalise(body);
    try {
      await d.transport(env).send({
        to: env.CONTACT_TO ?? '',
        from: env.CONTACT_FROM ?? '',
        replyTo: v.email,
        subject: `Portfolio enquiry: ${v.type} — ${v.name}`,
        text: [
          `Name: ${v.name}`,
          `Email: ${v.email}`,
          `Looking for: ${v.type}`,
          `Budget: ${v.budget || '—'}`,
          '',
          v.message,
        ].join('\n'),
      });
    } catch {
      return reply(502);
    }
    return reply(200);
  };
}

export const onRequestPost = createHandler();
