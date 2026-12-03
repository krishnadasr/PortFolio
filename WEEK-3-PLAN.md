# Week 3 build plan — Work

Phase: Develop · Mode: **autonomous** (no stops between tasks) · Owner review: once, at the PR

**Goal of the week:** the projects content pipeline, the home **02 Selected work** section (featured card, filters, Grid/List views, the cursor-following list preview, video sneak peeks), the `/work` page, the **project detail page** from `ProjectPage.dc.html`, and **build-time share images** for every page. Plus two Week 2 follow-ups: the How I work owner decision and more TBT headroom. At the end, the home page from the header to the end of Services, and the project page, match the boards at every width in both themes, and all checks pass.

**Read first:** `CLAUDE.md`, `docs/ROADMAP.md`, `docs/week-2/REPORT.md`, `docs/week-2/DECISIONS.md`, and in `design/boards/`: `Home.dc.html` (`#work`), `HomeMobile.dc.html` (02 — SELECTED WORK), `ProjectPage.dc.html`, `ShareImage.dc.html`, `canvas.json` (interactions 2 and 16). Reuse what exists (glass, buttons, chips, reveal, MotionService, ClipboardService, guards, compare helpers).

**Branch rule:** if the Week 2 PR is merged, branch `week-3` from an up-to-date `main`; otherwise from `week-2`, and say so at the top of the report.

---

## Task 0 — Week 2 follow-ups

1. **PR comments first:** `gh pr view week-2 --comments` and the review comments. The owner's comments win over this plan.
2. **DECISIONS #13 — owner decision (2026-12-02): "contrast-safe + stronger cue".** Keep the AA-passing opacity levels from Week 2. Make the steps light up through colour and weight, not opacity alone:
   - upcoming step: number `--muted`, name `--muted`, text `--muted`;
   - active step: number `--acc`, name `--text` at weight 600, text `--soft`;
   - passed step: number `--muted`, name `--text`, text `--muted`.

   Driven by the same CSS scroll-driven timeline. Animating `color` here is an approved exception to rule 4 (paint only, no layout); log it. Every state must pass 4.5:1 in both themes. Record the decision in `DECISIONS.md` as closed, and update the design-fidelity expectation for How I work (style parity on colours per state, not on the board's opacities).
3. **TBT headroom (target ≤ 150 ms median on `/`, budget stays 200):** enable Angular **incremental hydration** (`withIncrementalHydration()`). Wrap each below-the-fold home section in `@defer (on viewport; hydrate on viewport)` (or `hydrate on interaction` where that fits better). Check the Angular 22 docs. Sections are still server-rendered into the prerendered HTML, so DECISIONS #8 ("content in HTML, visible with JS off") still holds: re-run the JS-off test to prove it. Header, hero and the first screen hydrate immediately. Record TBT before/after.
4. **CI on GitHub:** `gh run list --branch main` / `gh pr checks`. If the Windows runner's screenshots differ from the committed baselines, fix the cause (fonts not loaded, DPR, font hinting). If the rendering can't match across machines, run visual and design suites in CI inside the official Playwright Docker image on `ubuntu-latest` and keep a separate `linux` baseline set; log it. CI must be green on this PR.
5. **Add to `CLAUDE.md` section 7 (Known inconsistencies, already decided):** the #13 decision, plus the three decisions from Task 4 and Task 3 below (project-page header/footer, `/work` composition, desktop Grid view). Commit as `docs: record week-3 design decisions`.

## Task 1 — Projects content pipeline (FR-28)

1. `content/projects/<slug>.md`, front matter per CLAUDE.md section 8, plus `placeholder: boolean`. The Markdown body holds the case-study sections as `## ` headings: "The problem", "What I built", "My role", "Key features" (list). `scripts/build-content.ts` (extend it) does the rest:
   - parses and **validates** every file (a schema in `scripts/`; a devDependency such as `zod` is fine). Errors name the file and field, and fail the build;
   - writes `src/generated/projects.json` (sorted by `order`, with derived `prev`/`next` slugs, wrapping around) and the prerender list for `/work/:slug` (`getPrerenderParams`);
   - renders Markdown with `marked` (+ `shiki` for code) at build time. No Markdown parser ships to the browser.
2. **Placeholder projects** until the owner sends real ones: six files mirroring the boards' copy (`[Project name]` featured web app, `[Project 2]` website, `[Project 3]` web app, `[Project 4]` landing page, `[Project 5]` e-commerce, `[Project 6]` website). Each has `placeholder: true`, board placeholder text, and no media and no metrics. List them in `CONTENT-REVIEW.md` under "Must fill before launch". A production check (warning now, an error from Week 6) reports any `placeholder: true`.
3. **Media fallback:** when a project has no poster, render the **CSS browser-frame mock exactly as drawn on the boards** (three dots, URL pill, text bars, amber button bar). The placeholder projects therefore match the boards 1:1. Real media replaces it automatically.
4. Media rules (FR-24, FR-30): posters as AVIF + WebP with `srcset`/`sizes` and explicit dimensions. Peeks: 6–8 s, muted, `playsinline loop preload="none"`, WebM + MP4 sources, about 1 MB, served from `public/media/` (Cloudflare Pages allows files up to 25 MiB). Walkthroughs: `src` is any URL (self-hosted or a video CDN, decided at launch) plus a VTT captions track. A build check warns if a peek is over 1.5 MB.
5. Test fixtures: `tests/fixtures/content/projects/` with the same six projects plus **real-looking media and metrics** (generated poster images, a 2-second test clip made with `ffmpeg-static` as a devDependency, captions VTT, results), so video, badge and results code paths are tested even before real content exists.

**Required tests**

| Check | Input | Expected |
|---|---|---|
| validation | fixture missing `title` | build fails: `content/projects/<file>.md: title is required` |
| validation | `type: 'blog'` | build fails naming the allowed values |
| order + wrap | orders 1…6 | prev of #1 = #6, next of #6 = #1, prev of #4 = #3 |
| routes | 6 projects | 6 prerendered `/work/<slug>/index.html` files |
| no parser in browser | build stats | no `marked`/`shiki`/`gray-matter` in any browser chunk |
| media fallback | project without poster | browser-frame mock rendered; no `<img>`; no broken requests |
| peek size | fixture peek 1.6 MB | build warning naming the file |

## Task 2 — Home 02 Selected work (FR-24–27, FR-35, FR-42)

**Desktop** (`Home.dc.html` `#work`): `--s1` band with hairlines, padding 128/40.
- **Header row:** label "02 — SELECTED WORK" + h2 "Projects I've shipped" (64 px). Right side: filter chips (All = solid `--chip-bg`/`--chip-text`, 600; others glass `--muted`, 500; height 40) and the glass Grid/List segmented toggle (`role="group"` "Project view", buttons with `aria-pressed`; active = `--text` bg / `--bg` text).
- **Featured card** (FR-25): link card, radius 32, padding 20, `--bg`, 12-col. Media span 7 (aspect 16/10, radius 20, glass "▶ SNEAK PEEK · 0:08" pill). Text span 5: "FEATURED · WEB APP · [YEAR]", h3 40 px, one-line summary, proof badges (FR-42, LIGHTHOUSE pill amber-outlined, others hairline; **only measured values render**), stack line, "Read case study →". Hover: lift 4 px + amber hairline + peek plays.
- **List view** (default on desktop, as drawn): rows `64px 1fr 180px 140px 120px 40px`, padding 26/16, hairlines: number, name 30 px, TYPE (Mono +0.08em), `LH nn` amber (hidden when not measured), year, ↗. Row hover `--s2`.
- **Floating preview (FR-35, interaction 2):** on a fine pointer, hovering a row shows a glass card (width 340, padding 10, radius 20, rotated −3°) that follows the cursor with lerp **0.15** via `gsap.quickTo` (rAF fallback). It plays the row's peek (or shows the mock when there is none) with the caption "▶ PLAYING · 0:08" (live time · duration). The board's "FOLLOWS CURSOR" text is a design annotation, not UI: don't render it, and log it. `aria-hidden="true"`, `pointer-events: none`, `data-overlap-ok`. It fades out on leave and stays inside the list's bounds.
- **Grid view:** not drawn on the desktop board. Build it from the **mobile card design** (media frame, "▶ PLAYS IN VIEW"-style pill reading "▶ SNEAK PEEK", TYPE · YEAR, name + ↗, one-line result) in a 3-column grid (2 at 768–1279). Log it as composition from approved parts. The chosen view persists in `localStorage`.
- **"View all projects →"** glass button → `/work`.

**Mobile** (`HomeMobile.dc.html`): label, h2, horizontally scrollable filter chips (no clipping guard failure: give the scroller `data-clip-ok` and real scroll), **cards only** (no toggle, no list), featured first. Each card: media frame with "▶ PLAYS IN VIEW", "FEATURED · WEB APP · [YEAR]", name + ↗, "[One-line result]". Shows **3**, then "Load more projects" adds 3 more and disappears when all are shown. Touch devices of any width get cards (FR-35).

**Behaviour:**
- Filters (FR-26): All · Websites · Web apps · Landing pages · E-commerce. Filtering applies to the featured card and the list/grid. The featured card hides when it doesn't match. Empty result: "No projects of this type yet." plus an "All" button. The active filter has `aria-pressed="true"`. A live region announces "n projects".
- Peeks (FR-24): desktop plays on card/row hover; touch plays when ≥ 60 % in view, **one at a time**, pausing when it leaves. No autoplay under reduced motion or `navigator.connection.saveData`; show the poster plus a play button instead. Videos never load before interaction or view (`preload="none"`, `src` set on demand).
- Home order: featured = `featured: true` (exactly one; the build fails otherwise), then the others by `order`.

**Required tests** (fixture projects: featured web app, P2 website, P3 web app, P4 landing page, P5 e-commerce, P6 website)

| Check | Input | Expected |
|---|---|---|
| counts | All / Websites / Web apps / Landing pages / E-commerce | 6 / 2 / 2 / 1 / 1 |
| featured + filter | Websites (desktop) | featured hidden; list rows P2, P6 |
| featured + filter | Web apps (desktop) | featured shown; list row P3 |
| mobile load more | 390, All | 3 cards (featured, P2, P3) → tap "Load more" → 6 cards, button gone |
| lerp `lerp(x, target, 0.15)` | 0→100 for 1 / 2 / 3 frames | 15 / 27.75 / 38.5875 |
| preview | hover row 1 at 1440, move the pointer 200 px | preview visible, rotate −3°, follows within 500 ms, stays inside the list; hidden on leave |
| preview on touch | mobile-390 | list and preview not rendered |
| one video at a time | mobile, scroll two cards into view in turn | only the most visible card's video playing |
| no early video | load `/`, no interaction | zero video requests |
| reduced motion / save-data | either set | no autoplay; poster + play button; tap plays |
| view persistence | choose Grid, reload | Grid active |
| proof badges | fixture without `metrics.lcp` | LCP badge absent, others present |
| design fidelity | List view, row 1 hovered, preview placed at the board position (top 40 px, left 44 % of the list) — or compared as its own crop | ≤ 3 % diff per crop, style parity exact |

## Task 3 — `/work` page (FR-27)

No board exists for it. Compose it from approved parts only: the global header; a page intro using the Work section's header row (label "02 — SELECTED WORK", **h1** "Projects I've shipped" at the h2's size), filters and Grid/List toggle; all projects (featured card first, then the list or grid); the "Need something like this?" CTA band from the project page; the footer. Mobile: cards, no Load more. Log the composition in DECISIONS and CLAUDE.md section 7. Title "Projects — [Name]", unique meta description, canonical, share image.

**Required tests:** all fixture projects listed; filters and toggle behave as on home; one h1; layout guards; a11y; visual baselines at 390/1440 both themes (no board, so no design-fidelity crop; style parity of shared parts against the home `#work` crop instead).

## Task 4 — Project detail page (FR-29–33, FR-42)

Build exactly from `ProjectPage.dc.html` (desktop, dark/light). Mobile is not drawn: derive it from the desktop page with the home mobile patterns (single column, 20 px gutters, mobile type sizes) and log it.

- **Shell decision (log it):** use the **global header** (with search and the theme toggle). The board's header leaves them out, but FR-4 (theme everywhere) and FR-39 (⌘K anywhere) need them. Use the board's **slim footer** ("© 2026 [Your Name]" · Privacy · GitHub · LinkedIn) plus "Back to top ↑" for FR-21.
- **Intro:** "← ALL WORK" (→ `/work`), meta line "WEB APP · [YEAR] · [CLIENT]", h1, one-sentence summary, a 4-item meta grid (ROLE, TIMELINE, TYPE, STACK), CTAs "Visit live site ↗" (primary) and "Code ↗" (glass; each hidden when its link is missing; external links `rel="noopener"`), glass proof badges LIGHTHOUSE / LCP / CLS / A11Y (only measured values). Hero rise r1–r3 as on the board (800 ms, 80 ms stagger).
- **Walkthrough (FR-30):** browser frame with URL pill, a centred round play button (`aria-label="Play walkthrough video"`), glass "WALKTHROUGH · 0:45 · CC". Nothing loads until play. On play, swap in `<video controls>` with captions `<track kind="captions" default>`, focus the video, and keep the same aspect ratio (no CLS). If there's no walkthrough, show the mock frame without the play button and pill.
- **Results (FR-31):** 3 big numbers, the first in `--acc`. The whole block is hidden when there are no results.
- **Story:** "01 — THE PROBLEM", "02 — WHAT I BUILT", "03 — MY ROLE" (label + h2 + 2–3 sentences) from the Markdown sections.
- **Gallery (FR-32):** a large desktop screenshot plus mobile view and detail, as laid out on the board ("CLICK TO ENLARGE" caption). Clicking opens a **lightbox**: native `<dialog>`, focus trap, Esc closes, ←/→ and on-screen buttons move between images, swipe on touch, focus returns to the thumbnail, Lenis paused, image alt text required. Placeholders: the board's cards.
- **Key features + Tech stack** (✦ list; Mono stack chips).
- **Prev / Next cards** (FR-33, wrap around) and the **CTA band** "Need something / like this?" + "Start a project →" (→ `/#contact`).
- SEO: `<title>` "[Project] — [Name]", meta description = summary, canonical, `CreativeWork` JSON-LD, share image.
- Below-the-fold blocks (gallery, features, prev/next) use `@defer (on viewport; hydrate on viewport)`, server-rendered.

**Required tests**

| Check | Input | Expected |
|---|---|---|
| no walkthrough request | load a project page, no click | zero video requests |
| play | click play | `<video controls>` focused, captions track present, no layout shift (CLS 0) |
| no walkthrough | fixture without walkthrough | frame mock, no play button |
| results hidden | fixture without results | no results block, no gap |
| CTAs | fixture without source link | "Code ↗" absent |
| lightbox | click screenshot → → → Esc | image 1 → 2 → 3 → closed; focus back on screenshot 1 |
| lightbox keyboard | Tab ×10 while open | focus stays inside |
| prev/next | project #1 | prev → #6, next → #2 |
| one h1 / JSON-LD | every project page | 1 h1; valid `CreativeWork` |
| design fidelity | `ProjectPage.{dark,light}` at 1440 vs a placeholder project page | ≤ 3 % per section; style parity exact (the header difference is masked and logged) |
| mobile | 360 / 390 | layout guards pass; visual baselines created |
| Lighthouse | one project page, mobile | all ≥ 90; LCP < 2.0 s; TBT < 200 ms |

## Task 5 — Share images (FR-49, SEO-3)

1. `scripts/share-images.ts` (run by `npm run content`): renders a 1200×630 PNG per route (home, `/work`, each project, `/privacy`; notes in Week 4) from the `ShareImage.dc.html` layout using `satori` + `@resvg/resvg-js` (devDependencies). Layout: ambient amber glow, monogram + name, "CASE STUDY · WEB APP" (home: a site label), title, subtitle, "LIGHTHOUSE [100]" / "LCP [0.9s]" (only when measured; home uses none), domain from `SITE.domain`.
2. satori can't read woff2. Use the static Geist / Geist Mono **woff or ttf** files at build time only (`@fontsource/geist` / `@fontsource/geist-mono` as devDependencies, or the official Geist release). Ship nothing new to the browser.
3. Output in `dist/…/og/<route>.png`. Every page's `og:image`, `og:image:width/height`, `twitter:card=summary_large_image` and `twitter:image` point to it (absolute URL from `SITE.domain`).

**Required tests:** every prerendered page has `og:image` whose file exists and is exactly 1200×630; the placeholder featured project's image vs the rendered `ShareImage` board PNG: ≤ 3 % pixel diff; long title (120 chars) wraps within the frame and is clamped to 3 lines (no overflow: check the text bounds in satori's output, or a pixel check that the margin columns are background); `check:seo` reports 0 pending items.

## Task 6 — Content drafts

Use board copy verbatim (brackets included) for the placeholder projects. Things you write yourself (alt texts, `aria-label`s, the empty-filter message, `/work` meta description, share-image labels) get `reviewed: false` and a line in `docs/CONTENT-REVIEW.md`. No invented metrics, clients or results, not even in placeholders: placeholder projects have none.

## Task 7 — Checks and handover

1. `npm run design:refs`, then `npm run check:all` green, locally **and** on CI.
2. Full-page design comparison of `/` (header → end of Services, Work in the board state) and of a placeholder project page vs `ProjectPage`, at 390/1440 (project page: 1440) in both themes.
3. Lighthouse mobile (3 runs, median) on `/`, `/work`, one project page, `/privacy`: all four ≥ 90; LCP, CLS, TBT; initial JS gzipped; lazy chunk sizes. Compare TBT with Week 2 (188 ms).
4. Look at every new screen yourself at 360, 390, 768, 1280, 1440, 1920 in both themes, including the open lightbox, the list preview mid-move, the empty filter state and the Grid view.
5. `docs/week-3/REPORT.md` with `compare/`, `DECISIONS.md`, `BLOCKERS.md`.
6. Proposed Week 4 scope (default: ROADMAP week 4).
7. `git push -u origin week-3` → `gh pr create --base <main or week-2> --head week-3 --title "Week 3: Work" --body-file docs/week-3/REPORT.md`. Do not merge.

## Not in Week 3

Notes, Contact, the ⌘K menu (the header button still only emits), the animated avatar behaviours, privacy/404 content, analytics, deployment.

## Owner actions this week

- Replace `.claude/settings.json` with the one in this week's pack (adds the `week-3` push rules).
- **Needed now for Week 4:** one clear, front-facing reference photo for the avatar likeness (stays private; don't commit it to the repo — send it to me in this chat).
- **When ready:** real projects. Per project: name, type, year, client (or "Personal"), a one-line result, role, timeline, stack, live/source links, a 6–8 s silent screen recording (any format; Claude Code converts it), an optional 30–60 s walkthrough, 3 screenshots (desktop, mobile, a detail), and real metrics if you have them. Drop them in `content/projects/_inbox/<project>/`, and next week's Task 0 turns them into project files. (Add `content/projects/_inbox/` to `.gitignore` this week so raw recordings never get committed.)

## Prompt to start Claude Code (paste once)

```
Read CLAUDE.md and WEEK-3-PLAN.md completely, then docs/week-2/REPORT.md and DECISIONS.md,
and the design boards the plan lists. Work in fully autonomous mode as CLAUDE.md section 2 describes:
apply the branch rule, do Task 0 first (my PR comments win over the plan), then complete Tasks 1–7 in
order without stopping to ask me anything. For every task, build it, write and run all the required
tests, look at the screenshots yourself, fix every failure (max 3 honest attempts per failure, then log
it in docs/week-3/BLOCKERS.md and continue), and commit. Never weaken a test, never push to main, never
merge, never deploy. Finish with check:all green locally and on CI, the report, the branch pushed and
one PR open for my review.
```
