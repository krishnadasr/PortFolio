import { describe, expect, it, vi } from 'vitest';
import {
  RESEND_API,
  SITEVERIFY,
  createHandler,
  logTransport,
  resendTransport,
  transportFor,
  type Env,
  type MailTransport,
} from './contact';

// Cloudflare's documented Turnstile test keys (docs/CONTACT-SETUP.md).
const PASS_SECRET = '1x0000000000000000000000000000000AA';
const FAIL_SECRET = '2x0000000000000000000000000000000AA';
const DUMMY_TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const NOW = Date.parse('2026-12-01T17:58:00Z');

/** siteverify as documented for the test secrets: 1x… passes the dummy token, 2x… always fails. */
const siteverify = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
  expect(String(url)).toBe(SITEVERIFY);
  const body = new URLSearchParams(String(init?.body));
  const success = body.get('secret') === PASS_SECRET && body.get('response') === DUMMY_TOKEN;
  return Response.json({ success, 'error-codes': success ? [] : ['invalid-input-response'] });
}) as unknown as typeof fetch;

const valid = {
  name: 'Asha Nair',
  email: 'asha@company.com',
  type: 'website',
  budget: '',
  message: 'I need a fast site for my clinic, ready by March.',
  t: String(NOW - 10_000),
  token: DUMMY_TOKEN,
};

function setup(
  env: Env = { TURNSTILE_SECRET: PASS_SECRET, MAIL_PROVIDER: 'log' },
  transport?: MailTransport,
) {
  const lines: string[] = [];
  const handler = createHandler({
    fetch: siteverify,
    now: () => NOW,
    transport: () => transport ?? logTransport((l) => lines.push(l)),
  });
  const post = (body: Record<string, string>) =>
    handler({
      request: new Request('https://example.com/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
      env,
    });
  return { handler, post, lines, env };
}

describe('POST /api/contact', () => {
  it('valid body + passing Turnstile test key → 200 { ok: true }, one log entry', async () => {
    const { post, lines } = setup();
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('reply-to=asha@company.com');
  });

  it('failing Turnstile test key → 403, nothing sent', async () => {
    const { post, lines } = setup({ TURNSTILE_SECRET: FAIL_SECRET, MAIL_PROVIDER: 'log' });
    const res = await post(valid);
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false });
    expect(lines).toEqual([]);
  });

  it('no token or no secret → 403', async () => {
    expect((await setup().post({ ...valid, token: '' })).status).toBe(403);
    expect((await setup({ MAIL_PROVIDER: 'log' }).post(valid)).status).toBe(403);
  });

  it.each([
    ['honeypot filled', { company: 'Acme' }],
    ['submitted after 1 s', { t: String(NOW - 1000) }],
    ['no start time', { t: '' }],
  ])('%s → 400, nothing sent', async (_, extra) => {
    const { post, lines } = setup();
    expect((await post({ ...valid, ...extra })).status).toBe(400);
    expect(lines).toEqual([]);
  });

  it('server-side validation with the shared rules → 400 with field errors', async () => {
    const res = await setup().post({ ...valid, name: 'A', message: 'too short' });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, errors: { name: 'short', message: 'short' } });
  });

  it('transport throws → 502 { ok: false }', async () => {
    const res = await setup(undefined, { send: () => Promise.reject(new Error('down')) }).post(
      valid,
    );
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ ok: false });
  });

  it('non-JS form POST: 303 to /?sent=1#contact, or /?error=1#contact', async () => {
    const { handler } = setup();
    const form = (extra: Record<string, string> = {}) => {
      const f = new FormData();
      const fields = { ...valid, ...extra };
      for (const [k, v] of Object.entries(fields)) if (k !== 'token') f.append(k, v);
      f.append('cf-turnstile-response', fields.token);
      // The hidden mobile select posts an empty `type` too: the first non-empty value wins.
      f.append('type', '');
      return handler({
        request: new Request('https://example.com/api/contact', { method: 'POST', body: f }),
        env: { TURNSTILE_SECRET: PASS_SECRET, MAIL_PROVIDER: 'log' },
      });
    };
    const ok = await form();
    expect(ok.status).toBe(303);
    expect(ok.headers.get('Location')).toBe('/?sent=1#contact');
    const bad = await form({ email: 'nope' });
    expect(bad.headers.get('Location')).toBe('/?error=1#contact');
  });
});

describe('mail transports', () => {
  it('Resend: POST with bearer key, reply_to the sender; throws on a non-2xx', async () => {
    const f = vi.fn(
      async () => new Response('{"id":"1"}', { status: 200 }),
    ) as unknown as typeof fetch;
    const mail = {
      to: 'me@x.test',
      from: 'site@x.test',
      replyTo: 'a@b.test',
      subject: 's',
      text: 't',
    };
    await resendTransport('re_test', f).send(mail);
    const [url, init] = (f as unknown as ReturnType<typeof vi.fn>).mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(url).toBe(RESEND_API);
    expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer re_test');
    expect(JSON.parse(String(init.body))).toMatchObject({ reply_to: 'a@b.test', to: 'me@x.test' });
    const down = vi.fn(async () => new Response('', { status: 500 })) as unknown as typeof fetch;
    await expect(resendTransport('re_test', down).send(mail)).rejects.toThrow('Resend 500');
  });

  it('MAIL_PROVIDER picks the transport; Resend needs its key', () => {
    expect(transportFor({ MAIL_PROVIDER: 'log' })).toBeTruthy();
    expect(transportFor({ RESEND_API_KEY: 're_x' })).toBeTruthy();
    expect(() => transportFor({})).toThrow('RESEND_API_KEY');
  });
});
