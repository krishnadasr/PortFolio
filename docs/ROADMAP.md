# Roadmap — 6 weeks to launch-ready

Agreed 2026-12-01. Every week is autonomous: Claude Code builds, tests and fixes on its own, then opens one PR. The owner reviews and merges. Testing runs inside every task; there is no separate test week.

| Week | Theme | Scope (requirement IDs) | Exit criteria |
|---|---|---|---|
| 1 | Foundations + Hero | Repo, Angular 22 SSG, CI, full test harness, design references · tokens, themes, fonts, glass · content model · header pill + scroll state + scroll-spy, mobile menu, theme circle reveal, skip link, footer (FR-1–4, 21, 36 toggle, 45, 50) · **Hero complete**: badge + pulse, h1, role line, CTAs, magnetic CTA, speed proof, links, avatar card with static SVG avatar + CSS blink/wave/float, floating glass chips, hero rise (FR-5–9, 34, ANIM-1, ANIM-4, ANIM-6) | Header, hero, footer match boards at 390 + 1440 in both themes; all suites green; Lighthouse ≥ 90 mobile |
| 2 | Intro sections + motion layer | Lazy GSAP/ScrollTrigger + Lenis service, section reveal directive (ANIM-2, ANIM-3) · skills marquee (FR-46) · 01 About + stats (FR-10, 11) · How I work, scroll-lit (FR-12, 41) · For recruiters card + "I'm hiring" jump (FR-37) · 03 Services editorial accordion + skills groups (FR-13–15, 40) · 04 Kind words, hidden until real (FR-48) | Whole home page top to Services matches boards; reduced-motion + CLS tests green |
| 3 | Work | Content pipeline (projects Markdown → JSON, prerender routes) · 02 Selected work: featured card, proof badges, filters, Grid/List toggle, list hover preview following cursor, card video peeks (FR-24–27, 35, 42) · `/work` list · `/work/[slug]` detail: summary, walkthrough video, case-study sections, gallery + lightbox, results, prev/next, CTA (FR-28–33) · build-time share images (FR-49) | ProjectPage board matches; video never blocks LCP; fixtures cover all project types |
| 4 | Notes, Contact, extras, avatar | Notes pipeline, home 05 Notes, `/notes`, post pages (FR-47) · 06 Contact: glass form, validation, Turnstile, Pages Function, success/error states, local time, Book a call, copy email, links (FR-16–20, 38) · ⌘K command menu, lazy (FR-39) · console greeting (FR-44) · Privacy + 404 (FR-22, 23) · **avatar animated**: wave on load, eyes follow cursor, smile on Hire-me hover, looks toward active section, sunglasses in light mode (FR-8, 36, 43) | Every board on the canvas is built; full design-fidelity run green |
| 5 | Remaining development | `_headers` CSP/HSTS, `_redirects` · analytics beacon + conversion events (CONV-2, 3) · Pages + Pages Function env docs · strict placeholder check script. Hardening moved to Week 6 (see below) | Features built; build, lint and existing suites stay green |
| 6 | Hardening + launch-ready | **First: the items moved to Week 6 (below)** · Swap in all real owner content received · strict placeholder check (run the Week 5 script, zero left) · `docs/LAUNCH-CHECKLIST.md` (domain, DNS, HTTPS, Search Console, Bing, analytics, LinkedIn/GitHub links) · final full regression | All budgets met on every page; zero axe violations; zero design-fidelity failures; `check:all` green with real content; owner deploys using the checklist |

## Owner deliveries (launch is blocked without these)

| Needed by | Item |
|---|---|
| Week 3 | Reference photo for the avatar likeness (private) · real projects: 6–8 s peeks, 30–60 s walkthroughs, screenshots, real metrics |
| Week 4 | Name, city, role line, bio · skills, services, prices · resume PDF · contact email · Cal.com link · GitHub/LinkedIn URLs |
| Week 5 | Domain · Cloudflare account · Turnstile keys · mail/form provider key |
| Any time | Testimonials and client logos (real only) · first notes/blog posts |

## Moved to Week 6 (owner decision, 2026-12-09)

The owner wants development finished first and the testing and hardening done together in the last week. Week 5 builds the remaining features. Week 6 starts with the items below, then does its own launch scope.

**Week 4 leftovers (PR #7):**
- `how-i-work.component.spec.ts` "renders … the static label without scroll-driven support" fails on CI (1 of 175). It passes locally. It expects "5 STEPS" but gets "STEP 5 OF 5 · …", so an earlier spec probably leaves `CSS.supports('animation-timeline: view()')` or scroll state behind. Fix the leak, not the expectation.
- Fill the "Lighthouse, CI" table in `docs/week-4/REPORT.md` with the medians from the first green CI run (`8001208`).
- Get CI green on the Week 4 PR before it merges.

**Week 5 hardening, moved here:**
- Full design sweep of every board, state and width.
- Cross-browser fixes (Chromium, Firefox, WebKit).
- Full a11y audit: keyboard, screen-reader labels, and an axe scan of the contact form's error and success states.
- Performance tuning to budget on every page type. CI Lighthouse is the gate (TBT ≤ 200 ms; target ≤ 150 ms).
- SEO sweep (SEO-1–7).
- Known flakes (`docs/week-4/BLOCKERS.md`):
  - #1, Angular event replay can lose a click in the first ~10 ms after DOMContentLoaded: report it upstream, look for an app-side guard;
  - #2, WebKit crash in one ⌘K test: capture a crash log.

**What stays in place:** every task still keeps its build, lint and existing suites green (CLAUDE.md §2, rule 8). Only the new hardening work and the sweeps move. *Risk:* a problem found in Week 6 is fixed later and costs more, so Week 6 has less room for owner content.

**Week 5 is now development only:**
- analytics beacon + conversion events (CONV-2, CONV-3);
- `_headers` CSP/HSTS and `_redirects`;
- Cloudflare Pages + Pages Function environment docs;
- the strict placeholder check script.
