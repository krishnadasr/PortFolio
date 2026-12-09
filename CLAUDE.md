# CLAUDE.md — Portfolio site

You are building a personal web-developer portfolio in **Angular 22**. The design is approved and final. Your job is to build it **exactly as designed**, prove it with automated tests, and hand over one pull request per week.

- Requirements (FR-1…FR-50, SEO-n, ANIM-n, CONV-n): https://claude.ai/artifact/EHPKHshp2vQSshPmE5Mgj6
- Design canvas (approved, read-only for you): https://claude.ai/artifact/UkWbaFeoZWPiWLJs7UuDHS
- **The design source is in this repo:** `design/boards/*.dc.html` (exact copy of the approved boards). Read the board before building any section. It holds the exact copy, sizes, spacing, colours and states.
- Roadmap: `docs/ROADMAP.md` · This week: `WEEK-N-PLAN.md` at the repo root.

Current phase: **Develop** (6-week build, launch-ready at the end of Week 6).

---

## 1. Project rules (never break these)

1. **Build exactly as designed.** Every section, piece of copy, animation, hover state and effect on the approved boards gets built. Nothing skipped, simplified or "improved". If something cannot be built as drawn, build the closest version, log it in `DECISIONS.md` with a screenshot comparison, and flag it in the weekly report.
2. **One content source.** Profile, skills, services, facts and links live in `content/owner.yml` (generated into `src/generated/owner.ts`, re-exported by `src/content/profile.ts` and `site.config.ts`; week-5). Projects and notes are one Markdown file each. Components never hard-code copy that the content model owns.
3. **Performance budget:** Lighthouse mobile ≥ 90 in all four categories on every page type; LCP < 2.0 s; CLS < 0.05; INP < 200 ms (TBT < 200 ms in lab); initial JS ≤ 150 KB gzipped.
4. **Motion with restraint:** only `transform` and `opacity` animate; each transition ≤ 0.8 s; the hero sequence ≤ 1.2 s total; ambient loops (pulse 2.4 s, marquee 45 s, float) are allowed but pause off-screen; **everything stops under `prefers-reduced-motion`**. No scroll-jacking: Lenis runs only on fine pointers; touch keeps native scroll.
5. **Accessible:** WCAG 2.2 AA in both themes, full keyboard use, visible focus, skip link, real `<button>`/`<a>`/`<label>`.
6. **Honest content:** no invented numbers, clients or testimonials. Placeholders stay as `[PLACEHOLDER]`-style text until the owner sends real content. Sections that need real content (Kind words, Notes, proof badges, results) are hidden until real data exists.
7. **No ads, no cookie trackers.** Cloudflare Web Analytics only.
8. **Never weaken a test to make it pass.** No skipping, no raising thresholds, no re-baselining a screenshot to hide a bug.
9. **Challenge, don't agree.** If a rule conflicts with the design or the budget, write it down in `DECISIONS.md` and pick the option that keeps the design and the budget; never silently drop either.

## 2. How you work (fully autonomous, every week, including Week 1)

The owner reviews **once per week**, at the PR. Do not stop between tasks and do not ask questions in the terminal.

- Branch: `week-N` from `main`. If last week's PR is not merged yet, branch from `week-(N-1)` and say so in the report.
- **Testing cadence (owner decision, 2026-12-09).** **Weeks 5 onward, per task: fast checks only** — `npm run check:fast` (lint, content, typecheck, Vitest for the whole app and scripts, production build with prerender, and the Playwright smoke run in `tests/smoke/`: `desktop-1440` + `mobile-390`, dark theme, every route loads with no console errors, no horizontal overflow and its key landmarks; target < 5 min), plus unit tests for all new logic. **Week 6: the full suite** (`check:all`: every project, both themes, visual, design fidelity, axe, CI Lighthouse) and fixing everything it finds. Rule 8 still holds: nothing is deleted, skipped in code or weakened; the heavy suites simply don't run per task. **No screenshot baseline is updated before Week 6**: a change that intentionally alters a page's look goes in `docs/week-6/REBASELINE-LIST.md` (page, what changed, why). New e2e specs for Week 5 features are written in Week 6. The steps below describe the full cadence that Week 6 returns to.
- For every task: **build → unit tests → UI/layout tests → visual + design-fidelity tests → look at the screenshots yourself → fix → commit.** A task is done only when its definition of done (section 12) passes.
- **Fix loop:** when a check fails, find the root cause and fix it, then re-run. After **3 honest attempts** on the same failure, log it in `docs/week-N/BLOCKERS.md` (what, evidence, what you tried, what would unblock it) and continue with independent tasks.
- **Judgement calls** go in `docs/week-N/DECISIONS.md`: what, why, how to undo. Keep going.
- **Look at your own work.** Playwright saves screenshots; open them (you can read PNGs) and compare against `design/reference/png/` for every new or changed section at 390 and 1440 px in both themes before you call the task done.
- **Never:** push to or merge into `main`; merge any PR; deploy; force-push; `git reset --hard`; `rm -rf`; add a runtime dependency not listed in section 3; commit secrets or `.env`; change a test expectation to match a bug; weaken the CSP.
- Content you write yourself (alt text, meta descriptions, empty states) gets `reviewed: false` in its data or an entry in `docs/CONTENT-REVIEW.md`.
- **End of every week:** `npm run check:all` green (Week 5: `check:fast` green and the full CI workflow started with `gh workflow run ci.yml --ref week-N`, not awaited) → `docs/week-N/REPORT.md` → push `week-N` → `gh pr create` (title `Week N: <theme>`), body = the report. Do not merge.

### Weekly report (`docs/week-N/REPORT.md`)
1. Summary (5 lines max) and what was built, with FR IDs.
2. Check results: lint, unit (coverage %), e2e/UI, visual, design fidelity (per board/section: pass or diff %), axe, Lighthouse per page (4 scores + LCP/CLS/TBT), initial JS gzipped.
3. Side-by-side images (design vs build) for every section built this week: `docs/week-N/compare/*.png`.
4. Deviations from the design (should be none; each one with reason and screenshot).
5. Decisions, blockers, placeholders still open.
6. Proposed scope for next week.

## 3. Stack (fixed)

| Layer | Choice | Notes |
|---|---|---|
| Framework | Angular **22.x** (latest minor), standalone components, signals, **zoneless**, new control flow (`@if`, `@for`, `@defer`) | `ChangeDetectionStrategy.OnPush` everywhere; `input()`, `output()`, `inject()` |
| Rendering | `@angular/ssr`, **all routes prerendered (SSG)**, hydration with event replay | Browser-only code behind `afterNextRender` / `isPlatformBrowser`; never touch `window`/`document` during SSR |
| Language | TypeScript strict (`strict`, `noUncheckedIndexedAccess`), strict templates | |
| Styling | SCSS: component styles + partials in `src/styles/`; design tokens as CSS custom properties | **No Tailwind, no UI kit, no CSS-in-JS** |
| Fonts | Geist + Geist Mono, self-hosted variable woff2, latin subset, `font-display: swap`, preload the Geist file used above the fold | `@fontsource-variable/geist`, `@fontsource-variable/geist-mono` (copy the woff2 into `public/fonts/`) |
| Motion | CSS for small effects; **GSAP + ScrollTrigger** and **Lenis** loaded with `import()` after first paint + idle, browser only | Never in the initial bundle |
| Content | `src/content/profile.ts` (typed), `content/projects/*.md`, `content/notes/*.md` (front matter) → build script → `src/generated/*.json` + prerender route list | Build-time only: `gray-matter`, `marked`, `shiki` (devDependencies) |
| Share images | Build-time 1200×630 PNG per page/project from `design/boards/ShareImage.dc.html` layout | `satori` + `@resvg/resvg-js` (devDependencies) |
| Unit tests | **Vitest** (Angular's default runner) | |
| E2E / UI / visual | **Playwright** (Chromium, WebKit, Firefox) + `@axe-core/playwright` + `pixelmatch` + `pngjs` | |
| Performance | `@lhci/cli` (Lighthouse CI), bundle-size script | |
| Quality | `angular-eslint`, Prettier, Stylelint (`stylelint-config-standard-scss`), husky + lint-staged | |
| Hosting | Cloudflare Pages (static `dist/…/browser`), `public/_headers`, `public/_redirects`, Pages Function for the contact form | Deploy is done by the owner |
| Analytics | Cloudflare Web Analytics (beacon, no cookies), loaded after idle | |
| Booking | Cal.com link (no embed) | |

**Approved runtime dependencies:** Angular packages, `rxjs`, `tslib`, `gsap`, `lenis`. Everything else must be a devDependency or needs owner approval (log it in DECISIONS and do not add it).

Before using an API, check the Angular 22 docs (angular.dev) — your memory may be from an older version. If an API you planned on is still experimental in 22 (for example Signal Forms), use the stable alternative and log the choice.

## 4. Commands

| Script | What it does |
|---|---|
| `npm start` | Dev server |
| `npm run content` | Build content JSON, prerender routes and share images |
| `npm run content:import` | Turns each `content/projects/_inbox/<folder>/` into a project (media encoded, `.md` written, folder moved to `_done/`) |
| `npm run content:check` | Lists every placeholder left ("Blocks launch" / "Nice to have") and writes `docs/PLACEHOLDERS.md`; `-- --strict` exits 1 while anything blocks launch |
| `npm run build` | `content` + production build + prerender |
| `npm run serve:dist` | Serve the prerendered build on :4300 (what tests run against) |
| `npm run lint` | ESLint + Stylelint + Prettier check |
| `npm test` | Vitest unit tests with coverage |
| `npm run e2e` | All Playwright projects (functional, layout, a11y, animation) |
| `npm run test:visual` | Screenshot regression against committed baselines |
| `npm run design:refs` | Render `design/boards` → `design/reference/html` → `design/reference/png` |
| `npm run test:design` | Design-fidelity suite: build vs reference (pixel diff per section + style parity) |
| `npm run lhci` | Lighthouse CI, mobile, against `serve:dist` |
| `npm run check:bundle` | Fails if initial JS > 150 KB gzipped |
| `npm run check:seo` | Parses every prerendered HTML file for SEO rules |
| `npm run typecheck` | `tsc` over the app, the app specs and the Node side (scripts, functions, tests) |
| `npm run test:smoke` | Playwright smoke run (`tests/smoke/`, desktop-1440 + mobile-390, dark) against `serve:dist` |
| `npm run check:fast` | Per-task gate from Week 5: lint → content → typecheck → unit → build → smoke (< 5 min) |
| `npm run check:all` | All of the above in order; must be green before any PR (Week 5: before the Week 6 launch PRs) |

## 5. Folder structure

```
design/
  boards/            approved .dc.html boards (read-only source of truth)
  tools/             render-boards.mjs, shoot-references.ts
  reference/html/    rendered boards (generated)
  reference/png/     reference screenshots (generated, committed)
content/
  projects/*.md      one file per project (FR-28)
  notes/*.md         one file per post (FR-47)
docs/
  ROADMAP.md  CONTENT-REVIEW.md  LAUNCH-CHECKLIST.md (week 6)
  week-N/  REPORT.md  DECISIONS.md  BLOCKERS.md  compare/
scripts/             build-content.ts, share-images.ts, check-bundle.ts, check-seo.ts
src/
  app/
    core/            theme, motion, viewport, analytics, seo, platform services
    layout/          header, mobile-menu, footer, skip-link, command-menu (lazy)
    sections/        hero, marquee, about, how-i-work, work, recruiters, services, kind-words, notes, contact
    pages/           home, work-list, project, notes-list, note, privacy, not-found
    shared/          ui/ (button, glass-chip, badge, section-label…), pipes, directives (reveal, magnetic)
    avatar/          avatar component + SVG parts
  content/           profile.ts, site.config.ts, types.ts
  generated/         content JSON (generated, git-ignored)
  styles/            _tokens.scss _themes.scss _type.scss _glass.scss _motion.scss _mixins.scss _breakpoints.scss styles.scss
public/              fonts/, _headers, _redirects, favicon set, robots.txt (sitemap generated)
tests/
  e2e/               functional flows
  ui/                layout guards (overlap, clipping, overflow, touch targets, above the fold)
  visual/            screenshot regression (+ __screenshots__)
  design/            design-fidelity vs reference
  a11y/              axe + keyboard
  motion/            animation end states, reduced motion, CLS during animation
  helpers/           layout-guards.ts, compare.ts, states.ts
```

## 6. Design tokens (from the approved style guide and boards — exact values)

Theme is a `data-theme="dark|light"` attribute on `<html>`, set by a tiny inline script in `index.html` **before first paint** (no flash). Resolution order: saved choice in `localStorage` → system `prefers-color-scheme` → dark. Toggling saves the choice (FR-4).

```scss
:root, [data-theme='dark'] {
  --bg: #0B0B0D;  --s1: #141417;  --s2: #1C1C21;  --line: #2A2A31;
  --text: #F2F0EB; --muted: #A3A1A8; --soft: #C9C7CC; --faint: #6B6970;
  --acc: #F5B544;            /* amber as text */
  --amber: #F5B544; --amber-hover: #FFC867; --on-amber: #1A1204;
  --chip-bg: #F2F0EB; --chip-text: #0B0B0D;
  --grid-dot: rgba(255,255,255,.07);
  --g-bg: rgba(255,255,255,.06); --g-line: rgba(255,255,255,.14); --g-hi: rgba(255,255,255,.22);
  --btn-line: #3A3A42; --disabled-bg: #2A2A31; --disabled-text: #6B6970;
  --error: #F87171; --error-text: #FCA5A5;
  --ok-bg: rgba(74,222,128,.1); --ok-line: rgba(74,222,128,.3); --ok-text: #BBF7D0;
  --shadow-hover: 0 24px 48px -24px rgba(0,0,0,.6);
  color-scheme: dark;
}
[data-theme='light'] {
  --bg: #F7F6F3;  --s1: #FFFFFF;  --s2: #EFEDE8;  --line: #E0DDD6;
  --text: #141416; --muted: #5E5C63; --soft: #3A383F;
  --acc: #9A5B00;
  --chip-bg: #141416; --chip-text: #F7F6F3;
  --grid-dot: rgba(0,0,0,.07);
  --g-bg: rgba(255,255,255,.55); --g-line: rgba(20,20,22,.10); --g-hi: rgba(255,255,255,.95);
  --shadow-hover: 0 24px 48px -24px rgba(20,20,22,.18);
  color-scheme: light;
}
```
Light-theme values not listed (amber fill, on-amber, error/ok) are the same as dark. If a board uses a colour not in this list, add it as a token, never as a literal in a component.

**Glass** (`_glass.scss`, mixin `glass()`): `background: var(--g-bg); border: 1px solid var(--g-line); backdrop-filter: blur(18px) saturate(170%)` (+ `-webkit-`); `box-shadow: inset 0 1px 0 var(--g-hi), 0 12px 32px -16px rgba(0,0,0,.45)`. Fallback to `background: var(--s2)` and no blur under `@media (prefers-reduced-transparency: reduce)` and `@supports not (backdrop-filter: blur(1px))`. Used only on: header pill, secondary buttons, chips, badges, floating labels, toggles, command menu, recruiters card, contact form, Now line.

**Primary button (glossy amber):** `background: var(--amber); color: var(--on-amber); box-shadow: inset 0 1px 0 rgba(255,255,255,.6), inset 0 -3px 8px rgba(150,85,0,.28), 0 12px 32px -12px rgba(245,181,68,.6)`; hover `background: var(--amber-hover); transform: translateY(-1px)`; focus `outline: 2px solid var(--text); outline-offset: 3px`; disabled `var(--disabled-bg)` / `var(--disabled-text)`. Heights: 56 (hero/contact), 52 (section), 44 (inline), 40 (header).

**Type** (Geist; display uses `font-weight: 600; line-height: 1`):

| Token | Size / line-height / weight | Letter-spacing |
|---|---|---|
| display (hero h1) | 112 / 0.92 / 600 | −0.05em |
| h1 | 64 / 1.0 / 600 | −0.045em |
| h2 | 44–52 / 1.05–1.08 / 600 (per board) | −0.035 to −0.04em |
| h3 | 24 / 1.2 / 600 | −0.01em |
| lead | 21 / 1.5 / 400 (hero role line: 30 / 1.25, −0.02em) | |
| body | 16 / 1.65 / 400, colour `--soft` | |
| small | 14 / 1.5 / 500, colour `--muted` | |
| label | Geist Mono 12 / 500, +0.14em, uppercase, colour `--acc` | |

The boards are the final word on per-section sizes (for example About h2 = 52 px, Work h2 = 64 px, Contact h2 = 72 px, footer name = 160 px). Mobile sizes come from `HomeMobile.dc.html`; use `clamp()` between the mobile and desktop values so 768–1280 px scales smoothly.

**Spacing:** 4 px base — 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 (`--sp-1`…`--sp-10`). Section padding desktop 128 / 96 / 112 per board; content `max-width: 1240px; padding-inline: 40px` (mobile per board).
**Radius:** 8 inputs-small · 12 small · 14 form inputs · 20 cards · 24 stat/note cards · 28 panels · 32 featured/forms · 36 avatar frame · 999 pill.
**Depth:** surfaces + 1 px hairlines, no resting shadows; one hover shadow `--shadow-hover`.
**Grid:** 12 columns, gap 40 px at ≥ 1024 px.
**Breakpoints:** `sm 480`, `md 768`, `lg 1024`, `xl 1280`. Test widths: 360, 390, 768, 1280, 1440, 1920.

**Motion tokens:**

| Token | Value | Used for |
|---|---|---|
| `--ease` | `cubic-bezier(.22,1,.36,1)` | everything |
| hero rise | 800 ms, 80 ms stagger, from `translateY(28px)` | badge → h1 → role line → CTAs → speed proof; avatar with line 3 |
| section reveal | 700 ms, fade + rise 24 px, once, at 20 % in view | headings, cards |
| card hover | 300–350 ms, lift 4 px, hairline → amber, video plays | |
| magnetic CTA | follow cursor ≤ 6 px, fine pointer only | primary CTA |
| live dot | pulse 2.4 s loop | availability badge, contact time |
| float | 6 s / 7 s (−2 s offset) loops | avatar, floating chips |
| avatar blink / wave | 4.5 s / 4 s loops (board keyframes) | avatar |
| theme switch | circle reveal from the toggle, 500 ms (View Transitions), cross-fade fallback 250 ms | |
| list hover preview | follows cursor, lerp 0.15, rotate −3° | Work list view |
| marquee | 45 s linear loop, pauses on hover, hovered word → amber | skills strip |
| Lenis | lerp 0.1, fine pointer only | |
| How I work | CSS scroll-driven (`animation-timeline: view()`), no JS; static list fallback | |

## 7. Design fidelity rules

- **Boards to build from** (canvas page "Visual design"): `Home.dc.html` (desktop, `theme` dark/light), `HomeMobile.dc.html` (390, dark/light), `ProjectPage.dc.html` (dark/light), `CommandMenu.dc.html`, `ShareImage.dc.html`, plus `MobileMenu.dc.html` and `Utility.dc.html` (404 + Privacy, from the wireframe page — style them with Ink & Amber tokens). `StyleGuide.dc.html` defines tokens and component states. Ignore `Main`, `Mobile`, `ProjectDetail*` (old wireframes) except for structure hints.
- **Copy:** use the board copy verbatim (including `[PLACEHOLDER]` brackets) through the content model, so the build and the boards compare 1:1 until real content arrives.
- **Frozen states on the boards are live states on the site.** Build the interaction, and in design-fidelity tests drive the site into the same state before comparing:
  - nav pill "Work" highlighted = scroll-spy active section;
  - Work in **List** view with row 1 hovered and its floating preview visible;
  - Services row 01 open (accordion), others closed;
  - How I work at "step 2 of 5" = scroll-driven state; progress bar 40 %;
  - Kind words and Notes are shown on the board with placeholders; on the site they are hidden until real content exists (rule 6). Design tests render them with fixture content.
  - Contact local time "11:28 PM" = live clock; tests freeze the clock at 23:28 in `Asia/Kolkata`.
  - Speed proof "0.6 s" = measured value; tests stub it to 600 ms.
- **Known inconsistencies, already decided:**
  - `HomeMobile` light board shows plain glasses; FR-36 wins: **sunglasses in light mode on every size**. (Superseded 2026-12-10: the avatar is the owner's cartoon without glasses, see Avatar below.)
  - Hero rise: board keyframes use 0.9 s; the approved motion spec says 800 ms / 80 ms stagger → use 800 ms.
  - Theme default: style guide says "Dark = default"; FR-4 says follow the system. Use FR-4, falling back to dark.
  - Header "Search ⌘K" links to the command-menu board → it opens the ⌘K menu.
  - How I work step states (owner, 2026-12-02, week-2 #13): keep the AA-safe dim opacities and light the steps by colour and weight — upcoming: number/name/text `--muted`; active: number `--acc`, name `--text` 600, text `--soft`; passed: number `--muted`, name `--text`, text `--muted`. Discrete colour switches on the scroll timeline are an approved exception to rule 4. Design tests check these per-state styles, not the board's opacities.
  - Project page shell: the **global header** (search + theme toggle; FR-4, FR-39) instead of the board's simplified header, and the board's **slim footer** ("© 2026 [Your Name]" · Privacy · GitHub · LinkedIn) plus "Back to top ↑" (FR-21). The header difference is masked in design tests.
  - `/work` has no board: composed from approved parts only — global header, the Work section header row (label + **h1** at the h2's size), filters and Grid/List toggle, all projects (featured first), the project page's "Need something like this?" CTA band, global footer. Mobile: cards, no Load more.
  - Desktop **Grid view** is not drawn: built from the HomeMobile card (media frame, "▶ SNEAK PEEK" pill, TYPE · YEAR, name + ↗, one-line result) in 3 columns (2 at 768–1279).
  - Home List preview: the board's "FOLLOWS CURSOR" caption is a design annotation, not UI; not rendered.
  - HomeMobile labels the third card "[Project 3] · LANDING PAGE"; the desktop board and the plan make [Project 3] a web app. Desktop/plan win.
  - Placeholder projects carry no metrics (rule 6), so the board's bracketed proof badges, `LH [nn]` values and results numbers are not rendered; design tests mask those regions and check their styles on fixture content.
  - Boards draw `a:hover { color: #F5B544 }` in both themes (≈ 1.7:1 on light). Hovered text uses `--acc` (week-3 DECISIONS #24); fills and hairlines stay `--amber`.
  - Week 4 (DECISIONS week-4):
    - Contact: "I'm looking for" starts empty; the board's "A website" is a frozen state the design test selects. Light-theme `--error-text`/`--ok-text` are darker for AA. Inputs add the site-wide 2 px focus ring to the board's amber hairline and glow.
    - ⌘K: the size label shows the measured chunk size ("~5 KB"; the board says ~3 KB). Shortcuts are capital letters on an empty input only (WCAG 2.1.4). "Download resume" sits in LINKS.
    - (Superseded 2026-12-10 by the owner's cartoon, see Avatar below.) The avatar smile was an opacity crossfade between mouth paths; the sunglasses crossfaded on theme change; the arm waved on the desktop dark variant.
    - Utility pages use the wireframe's hierarchy (404 h1 56, Privacy h1 40 / h2 20 / body 16, 640 px column) in Ink & Amber tokens. The privacy text is built from `SITE.services`.
- **Avatar:** the owner's own cartoon image (owner decision, 2026-12-10; replaces the code-drawn board SVG of 2026-12-01), background removed, on the board's amber halo, one image for both themes (`public/img/avatar-480|960.webp`). Keep it in `src/app/avatar/` behind one component API (`state`, `theme`, `label`). Behaviours are transforms on the image: float loop, a small lift on Hire-me hover/focus (FR-43), looks toward the active section, the 404 tilt. Eye-follow, blink, wave and the light-mode sunglasses swap are gone with the drawing. Static under reduced motion. It never blocks LCP.

## 8. Content model

`src/content/types.ts` defines `Profile`, `Skill`, `Service`, `Fact`, `Link`, `Testimonial`, `Project`, `Note`. `src/content/site.config.ts` holds `SITE = { name, domain, city, timezone: 'Asia/Kolkata', email, calLink, githubUrl, linkedinUrl, whatsappUrl?, resumeUrl, turnstileSiteKey }` — **brand name and domain live only here.**

Projects (`content/projects/<slug>.md`) front matter: `title, slug, type (website|web-app|landing-page|e-commerce), year, client, summary, role, timeline, stack[], featured, order, links {live, source?}, media {poster, peekWebm, peekMp4, walkthrough?, captions?, gallery[]}, metrics {lighthouse?, lcp?, cls?, a11y?, results[]?}, published, reviewed`. Body = case-study sections (problem, what I built, my role, key features). Notes: `title, slug, date, readingMinutes (computed), summary, published, reviewed`.

Rules: hide any block whose data is missing (results, proof badges, testimonials, notes); never render an empty card. Fixture content for tests lives in `tests/fixtures/content/`, never in `content/`.

## 9. Testing strategy (all automated)

**9.0 Cadence (owner decision, 2026-12-09).** From Week 5, each task runs `npm run check:fast` only (section 2). The suites below (9.1–9.9) all stay in the repo, unchanged, and run in full in Week 6 and on CI on demand: the CI workflow has a `fast` job (`check:fast`) on every push and PR, and `full` + `lighthouse` jobs on `workflow_dispatch` and on PRs labelled `full-test`.


Tests run against the **prerendered build** served by `npm run serve:dist` (Playwright `webServer`). Playwright projects:

| Project | Engine | Viewport |
|---|---|---|
| `mobile-360` | Chromium, touch | 360×780 |
| `mobile-390` | WebKit (iPhone), touch | 390×844 |
| `tablet-768` | Chromium | 768×1024 |
| `desktop-1280` | Chromium | 1280×800 |
| `desktop-1440` | Chromium | 1440×900 |
| `desktop-1920` | Chromium | 1920×1080 |
| `firefox-1440` | Firefox | 1440×900 |
| `webkit-1440` | WebKit | 1440×900 |

Each suite runs in **both themes** (fixture sets `localStorage` theme before load).

**9.1 Layout guards** (`tests/helpers/layout-guards.ts`, run on every page × project × theme):
- No horizontal overflow: `document.documentElement.scrollWidth <= innerWidth`.
- **No overlapping text:** collect visible text-bearing leaf elements (`getClientRects` of text nodes via Range); fail if any two from different elements intersect by > 2 px, unless an ancestor has `data-overlap-ok` (only for designed overlaps: floating chips over the avatar card, list preview, ambient glow — each use listed in DECISIONS).
- **No clipped text:** any element with `overflow: hidden|clip` or `text-overflow` whose `scrollWidth > clientWidth + 1` or `scrollHeight > clientHeight + 1` fails unless `data-clip-ok` (marquee only).
- Text stays inside the viewport and inside its section.
- Touch targets ≥ 44×44 px on touch projects for buttons and nav links (inline text links ≥ 24 px, WCAG 2.5.8).
- Every `<img>`/`<video>` has width/height or aspect-ratio (no CLS).
- No console errors or warnings during the run (the FR-44 console greeting is an allowed `console.log`).
- No broken internal links (crawl all prerendered pages).

**9.2 First view (above the fold):** on 390×844 and 1440×900 the header, availability badge, h1, role line, both hero CTAs and the speed proof are fully in the viewport without scrolling, and visible within 1.5 s of navigation. Fonts are loaded (`document.fonts.check('600 16px Geist')`). LCP (PerformanceObserver) < 2.0 s on desktop project; layout-shift sum < 0.05 during load and during the hero animation.

**9.3 Motion tests** (`tests/motion/`):
- After animations finish, every animated element is at its end state (`opacity: 1`, `transform: none` or its designed resting value).
- `reducedMotion: 'reduce'`: `document.getAnimations()` has no running animations except none; Lenis not initialised; avatar static; marquee static; How I work shows the static list.
- Marquee pauses on hover (animation `playState === 'paused'`), hovered word turns `--acc`.
- Card hover lifts 4 px (bounding box delta) and border becomes amber.
- Magnetic CTA moves ≤ 6 px on desktop, not at all on touch.
- Theme toggle: `data-theme` flips, choice persists after reload, View Transition used when supported.
- GSAP/Lenis chunks are **not** requested before first paint and not in the initial bundle.

**9.4 Visual regression** (`tests/visual/`): `toHaveScreenshot` per section, both themes, at 390 and 1440 (full page also at 360, 768, 1280, 1920); `animations: 'disabled'`, caret hidden, fonts ready, dynamic values frozen (clock, speed proof); `maxDiffPixelRatio: 0.01`. Baselines are committed. Updating a baseline is allowed only for an intended change and must be listed in DECISIONS with before/after images.

**9.5 Design fidelity** (`tests/design/`): compare the build with the approved boards.
- `npm run design:refs` renders each board (`design/tools/render-boards.mjs`) and screenshots it with Playwright at the board width (1440 desktop, 390 mobile), reduced motion, fonts loaded → `design/reference/png/<board>.<theme>.png`, plus one PNG per section (sections located by heading text / ids).
- The site is driven into the board state (section 7), screenshot at the same width and theme, per section.
- **Pixel diff** per section with `pixelmatch` (threshold 0.1). Fail if a section's diff ratio > **3 %**; warn > 1 %. Write `diff.png` and a side-by-side `compare/*.png` for the report.
- **Style parity:** for each matched element (h1, every h2/h3, labels, buttons, chips, cards, inputs, stat numbers — matched by text in both pages) compare computed `font-size`, `font-weight`, `line-height`, `letter-spacing`, `color`, `background-color`, `border-radius`, `height`, padding, and position relative to its section. Tolerance: ±1 px for sizes, exact for colours and weights. Any mismatch fails.
- **Order parity:** section order and in-section element order equal the board.

**9.6 Accessibility** (`tests/a11y/`): axe with tags `wcag2a, wcag2aa, wcag21aa, wcag22aa` → zero violations on every page, both themes, with mobile menu open and ⌘K open. Keyboard: tab order follows visual order, skip link works, focus visible on every interactive element, mobile menu and command menu trap focus and close on Esc, accordion and toggles work with Enter/Space and expose `aria-expanded`/`aria-pressed`.

**9.7 Unit tests** (Vitest): every service, pipe, directive and pure function (theme resolution, speed-proof format, header scroll state, scroll-spy, local time, command filtering, content parsing, form validation). Coverage ≥ 90 % lines for `core/`, `content/`, `scripts/`.

**9.8 Performance:** `npm run lhci` (mobile preset, 3 runs, median) on `/`, one project page, `/notes`, `/privacy` with the budgets in rule 3; `npm run check:bundle` ≤ 150 KB gzipped initial JS.

**9.9 SEO** (`npm run check:seo` over `dist`): one `<h1>` per page; unique `<title>` and meta description; canonical; Open Graph + Twitter image (1200×630, file exists); `Person` + `WebSite` JSON-LD valid on home, `CreativeWork`/`BlogPosting` on detail pages; `sitemap.xml` lists every prerendered route; `robots.txt`; `lang="en"`.

## 10. Coding conventions

- One component per folder: `name.component.ts|html|scss|spec.ts`. Selectors prefixed `pf-`.
- Inline templates only for tiny components (≤ 15 lines).
- Signals for state, `computed()` for derived values; no manual subscriptions in components (use `toSignal` or `takeUntilDestroyed`).
- Below-the-fold sections in `@defer (on viewport; prefetch on idle)` with a placeholder of the **same height** (no CLS). Hero, header and the first screen are never deferred.
- Browser-only code (GSAP, Lenis, matchMedia, IntersectionObserver, Navigation Timing, clipboard) only inside `afterNextRender` or services guarded by `isPlatformBrowser`.
- SCSS: tokens via CSS variables only; no hex literals in components (Stylelint rule); BEM-ish class names; `rem` for type, `px` allowed for hairlines and radii.
- Images: AVIF/WebP with `srcset`/`sizes`, `NgOptimizedImage`, explicit dimensions; hero assets preloaded; videos `muted playsinline loop preload="none"`, paused off-screen.
- Accessibility: decorative SVG `aria-hidden="true"`; meaningful SVG `role="img" aria-label`; icon-only buttons have `aria-label`.
- Every interactive element works with mouse, touch and keyboard.
- No `any`, no `!` non-null assertions in app code, no `console.*` except the FR-44 greeting.

## 11. Security, privacy, hosting

- `public/_headers`: strict CSP (self + Cloudflare analytics + Turnstile + Cal.com link only; `script-src` hashes for the inline theme script), HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `frame-ancestors 'none'`.
- No secrets in client code. Turnstile **site** key is public; the **secret** and any mail-provider key live in Cloudflare Pages environment variables only. Use `.env.example`, never `.env` in git.
- Contact form: client + server validation, Turnstile verified server-side in the Pages Function, honeypot field, rate limit, only the fields the form needs.

## 12. Definition of done (every task)

**From Week 5 (owner decision, 2026-12-09):** a task is done when `npm run check:fast` is green, its new logic has unit tests, any intended visual change is listed in `docs/week-6/REBASELINE-LIST.md`, and it is committed. The full list below applies again in Week 6, when the heavy suites run.

- [ ] Matches the board: section order, copy, sizes, spacing, colours, states, hover/focus, both themes, mobile and desktop.
- [ ] All interactions and animations from the board and the interactions note work, and stop under reduced motion.
- [ ] Unit tests for new logic; e2e for new flows.
- [ ] Layout guards, visual, design-fidelity, a11y suites green on all projects and both themes.
- [ ] You opened the screenshots and compared them with the reference yourself.
- [ ] Lighthouse and bundle budgets still met.
- [ ] `npm run lint` clean; no new warnings.
- [ ] Committed with a Conventional Commit message referencing FR IDs.

## 13. Git

- Conventional Commits: `feat(hero): speed proof (FR-34)`, `test(ui): overlap guard`, `fix(header): …`, `chore: …`.
- At least one commit per task; never commit generated `src/generated/`, `dist/`, `test-results/`. Do commit `design/reference/png/` and screenshot baselines.
- End every commit message with the co-author trailer your environment provides.

## 14. Owner-only items (track in every report)

Reference photo for the avatar likeness · name, city, role line, bio · final skills, services, prices · resume PDF · real projects (videos, screenshots, metrics) · testimonials and logos · domain · Cal.com link · contact email · Cloudflare account, Turnstile keys, form/mail provider key · GitHub/LinkedIn URLs. Until they arrive: board placeholders, listed under "Must fill before launch".
