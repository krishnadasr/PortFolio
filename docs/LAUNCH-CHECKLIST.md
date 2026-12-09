# Launch checklist (first draft, Week 5)

Everything below must be done before the site goes public. Week 6 finishes this list.

## 1. Owner content (blocks launch)

The live list is **[`docs/PLACEHOLDERS.md`](PLACEHOLDERS.md)**. `npm run content:check` generates it from the build: every `[placeholder]` still in `owner.yml`, the projects and notes, `example.com` and `github.com/[you]` links, a missing `resume.pdf`, empty keys, and `reviewed: false` content. At launch, `npm run content:check -- --strict` must pass (it exits 1 while anything under "Blocks launch" remains).

| Item | Where it goes | Done |
|---|---|---|
| Name, monogram, city, role line, bio, stats, recruiter facts | `content/owner.yml` | ☐ |
| Skills, services, prices (optional), Now line | `content/owner.yml` | ☐ |
| Email, Cal.com link, reply time, GitHub, LinkedIn, WhatsApp (optional) | `content/owner.yml` | ☐ |
| Resume | `public/resume.pdf` (name in `owner.yml`) | ☐ |
| Real projects: peek, walkthrough, screenshots, case study, real metrics | `content/projects/_inbox/` → `npm run content:import` | ☐ |
| Remove the six placeholder projects | delete `content/projects/project-*.md` once the real ones are in | ☐ |
| Testimonials and logos (real only, optional) | `content/owner.yml` | ☐ |
| Notes (optional) | `content/notes/*.md`, `published: true` | ☐ |
| Avatar likeness | from your photo (`docs/avatar/LIKENESS.md`) | ☑ |
| Review every `reviewed: false` text | `docs/CONTENT-REVIEW.md` | ☐ |
| Privacy page: form and analytics provider names, date | `owner.yml` `providers`, `PROFILE.privacy.updated` | ☐ |

## 2. Accounts and keys

| Item | Notes | Done |
|---|---|---|
| Domain bought, on Cloudflare DNS | `owner.yml` `domain` | ☐ |
| Cloudflare Pages project | `docs/DEPLOY.md` §1 | ☐ |
| Turnstile widget: site key in `owner.yml`, secret in `TURNSTILE_SECRET` | `docs/CONTACT-SETUP.md` | ☐ |
| Resend: verified sender domain, `RESEND_API_KEY`, `CONTACT_TO`, `CONTACT_FROM` | `docs/CONTACT-SETUP.md` | ☐ |
| Web Analytics on; Analytics Engine binding `EVENTS` | `docs/ANALYTICS.md` | ☐ |
| WAF rate-limit rule on `/api/contact` + `/api/event` | `docs/DEPLOY.md` §5 | ☐ |
| `www` → apex Bulk Redirect; Always Use HTTPS | `docs/DEPLOY.md` §4 | ☐ |

## 3. Search and profiles

| Item | Done |
|---|---|
| Google Search Console: add the domain (DNS or the `verification.google` tag in `owner.yml`), submit `https://yourdomain.com/sitemap.xml` | ☐ |
| Bing Webmaster Tools: import from Search Console or use `verification.bing`, submit the sitemap | ☐ |
| LinkedIn: the site in Contact info and on the Featured section | ☐ |
| GitHub: the site on your profile and in the repo's "About" | ☐ |
| Share the home page once in a LinkedIn post preview to check the share image | ☐ |

## 4. Decisions to make

| Decision | Default | Done |
|---|---|---|
| **HSTS preload.** Adds `preload` to `public/_headers` and submits at hstspreload.org. Every subdomain must stay HTTPS, and it's slow to undo. | Off until you confirm | ☐ |
| Keep `display: browser` in the manifest (no install prompt) | Yes | ☐ |

## 5. Week 6 test gates (all green before launch)

| Gate | Command |
|---|---|
| Lint, typecheck, unit (≥ 90 % lines on `core/`, `content/`, `scripts/`) | `npm run lint`, `npm run typecheck`, `npm test` |
| Production + fixtures builds, bundle ≤ 150 KB gz, SEO rules | `npm run build`, `npm run build:fixtures`, `npm run check:bundle`, `npm run check:seo` |
| E2E, layout guards, a11y (axe, both themes, every page, menus open, the contact form's error and success states), motion | `npm run e2e` (all 8 projects) |
| Visual regression, after re-baselining exactly `docs/week-6/REBASELINE-LIST.md` | `npm run test:visual` |
| Design fidelity (≤ 3 % per section, style parity exact) | `npm run test:design` |
| Lighthouse CI (mobile ≥ 90 in all four, LCP < 2.0 s, CLS < 0.05, TBT < 200 ms) | the `lighthouse` CI job |
| No placeholders left | `npm run content:check -- --strict` |
| Everything | `npm run check:all` + the CI `full` job on the release PR |
| On the preview deployment | the headers, redirects, `security.txt`, a contact form send, and an `/api/event` data point |
