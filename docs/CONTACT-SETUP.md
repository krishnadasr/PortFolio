# Contact form setup (owner, at deploy)

The 06 Contact form posts to `/api/contact`, a Cloudflare Pages Function (`functions/api/contact.ts`). It runs these checks, in order:
- it validates with the same rules as the form (`src/content/contact-form.ts`);
- it rejects bots: the hidden `company` field must be empty, and the form must have been open for at least 3 s;
- it verifies the Turnstile token with Cloudflare's siteverify API;
- it sends the message through the provider in `MAIL_PROVIDER`.

It replies with JSON `{ ok }` and a status of 200, 400, 403 or 502. A browser without JS gets a 303 redirect to `/?sent=1#contact` or `/?error=1#contact`.

## 1. Turnstile (spam check)

1. In the Cloudflare dashboard, go to **Turnstile → Add widget**. Set the hostname to your domain and the widget mode to **Managed**.
2. Put the **site key** (public) in `SITE.turnstileSiteKey` (`src/content/site.config.ts`). It ships with Cloudflare's test key, `1x00000000000000000000AA`, which always passes.
3. Put the **secret key** in the Pages environment variable `TURNSTILE_SECRET` (type: secret).

Test keys (Cloudflare docs, "Turnstile → Testing"). Test secrets only accept the dummy token `XXXX.DUMMY.TOKEN.XXXX`:

| | Passes | Fails |
|---|---|---|
| Site key | `1x00000000000000000000AA` | `2x00000000000000000000AB` |
| Secret | `1x0000000000000000000000000000000AA` | `2x0000000000000000000000000000000AA` |

The widget renders with `appearance: 'interaction-only'`, so it only appears when Cloudflare needs the visitor to click. The script loads only when the form comes near the viewport or gets focus, never at page load. The CSP in `public/_headers` already allows `https://challenges.cloudflare.com` in `script-src` and `frame-src`.

## 2. Mail provider

Default: **Resend** (HTTP API, no SDK needed).

| Variable | Value |
|---|---|
| `MAIL_PROVIDER` | `resend` (`log` only prints the message, for local runs) |
| `RESEND_API_KEY` | API key from resend.com (secret) |
| `CONTACT_TO` | your inbox |
| `CONTACT_FROM` | a sender on a domain you verified in Resend, e.g. `Portfolio <hello@yourdomain>` |

The message's `reply_to` is the visitor's email, so you can reply straight from your inbox. Another provider only needs a new `MailTransport` in `functions/api/contact.ts`.

## 3. Rate limit (Cloudflare WAF)

Add this under **Security → WAF → Rate limiting rules**:
- **If** URI Path equals `/api/contact` **and** Request Method equals `POST`;
- **rate** 5 requests per 10 minutes per IP;
- **then** Block for 10 minutes.

The free plan allows one rate-limiting rule, and this is the one to use.

## 4. Local run

Copy `.env.example` to `.dev.vars` (it is git-ignored), run `npm run build`, then run `npx wrangler pages dev dist/portfolio/browser`. Wrangler isn't a project dependency, so `npx` fetches it. With `MAIL_PROVIDER=log`, messages show up in the terminal.

Tests don't need any of this. The handler is unit-tested with the test keys (`functions/api/contact.spec.ts`), and the e2e tests route `/api/contact` and stub Turnstile.
