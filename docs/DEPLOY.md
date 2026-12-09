# Deploying to Cloudflare Pages (owner)

Claude Code never deploys. These are the steps for you, once. After that, every push to `main` deploys itself.

## 1. Create the Pages project

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**. Pick the GitHub repo.
2. Build settings:

   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `npm run build` |
   | Build output directory | `dist/portfolio/browser` |
   | Root directory | (empty) |

3. **Environment variables** (Settings → Variables and Secrets), for both Production and Preview:

   | Name | Type | Value |
   |---|---|---|
   | `NODE_VERSION` | text | `24` (the version in `.nvmrc`) |
   | `TURNSTILE_SECRET` | secret | the Turnstile **secret** key (step 4) |
   | `MAIL_PROVIDER` | text | `resend` |
   | `RESEND_API_KEY` | secret | your Resend API key |
   | `CONTACT_TO` | text | the inbox that gets the messages |
   | `CONTACT_FROM` | text | a sender on a domain you verified in Resend, for example `Portfolio <hello@yourdomain>` |

   The details for each are in `docs/CONTACT-SETUP.md`. Secrets never go in the repo or in `owner.yml`.

4. Save and deploy. The `functions/` folder is picked up automatically: `/api/contact` and `/api/event` become Pages Functions.

**Preview deployments:** every other branch (`week-6`, …) and every pull request gets its own preview URL, `<branch>.<project>.pages.dev`. Preview builds use the Preview variables. Test the contact form there before you merge.

## 2. Analytics

- **Page views:** Workers & Pages → your project → **Metrics → Web Analytics → Enable**. Or paste the token into `providers.cloudflareAnalyticsToken` in `owner.yml`. Use one, not both (`docs/ANALYTICS.md`).
- **Conversion events:** Settings → **Bindings → Add → Analytics Engine**, variable name `EVENTS`, dataset `portfolio_events`. Redeploy. Until you add it, `/api/event` answers 204 and stores nothing.

## 3. Turnstile

Turnstile → **Add widget** → hostname = your domain (add `<project>.pages.dev` too if you want the form to work on previews), mode **Managed**. Put the site key in `owner.yml` (`providers.turnstileSiteKey`) and the secret in `TURNSTILE_SECRET`.

## 4. Custom domain, HTTPS, www

1. Your project → **Custom domains → Set up a domain** → `yourdomain.com`. If the domain is on Cloudflare DNS, the record is added for you. HTTPS certificates are automatic.
2. Add `www.yourdomain.com` as a second custom domain too.
3. **www → apex:** Account → **Bulk Redirects** → create a list with `www.yourdomain.com` → `https://yourdomain.com`, status 301, with "Preserve path suffix" and "Include subdomains" off. Then create a Bulk Redirect rule that uses the list.
4. SSL/TLS → Edge Certificates: **Always Use HTTPS** on, minimum TLS 1.2.
5. Put the domain in `owner.yml` (`domain: yourdomain.com`) and push. Canonicals, the sitemap, share images and `security.txt` use it.

HSTS is sent without `preload`. Add `preload` (in `public/_headers`) and submit at hstspreload.org only once you're sure every subdomain will stay HTTPS. It's hard to undo. It's in the launch checklist.

## 5. Rate limiting (WAF)

Security → WAF → **Rate limiting rules** → Create. The free plan allows one rule, so cover both endpoints with it:
- **If** `URI Path` is in `/api/contact`, `/api/event` **and** `Request Method` equals `POST`;
- **rate** 30 requests per 10 minutes per IP (the contact form alone needs far fewer; events need a little room);
- **then** Block for 10 minutes.

On a paid plan, use two rules instead: `/api/contact` at 5 per 10 minutes, and `/api/event` at 60 per minute.

## 6. Check the deploy

- `https://yourdomain.com/` loads, and the theme follows your system.
- `https://yourdomain.com/privacy/` redirects to `/privacy`, and `/resume` gives the PDF.
- Response headers (DevTools → Network → the document): `Content-Security-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`.
- `/.well-known/security.txt`, `/sitemap.xml`, `/robots.txt` and `/manifest.webmanifest` load.
- Send yourself a message through the contact form.

## 7. Roll back

Workers & Pages → your project → **Deployments**. Find the last good deployment → **⋯ → Rollback to this deployment**. It's instant and needs no build. Then fix the problem on a branch, check it on its preview URL and merge again.

To stop deploys for a while: Settings → Builds → **Pause automatic deployments**.
