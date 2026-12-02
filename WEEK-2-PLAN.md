# Week 2 build plan — Intro sections + motion layer

Phase: Develop · Mode: **autonomous** (no stops between tasks) · Owner review: once, at the PR

**Goal of the week:** the motion layer (lazy GSAP + ScrollTrigger + Lenis, section reveals) and every home section between the hero and Work, built exactly from `Home.dc.html` (desktop) and `HomeMobile.dc.html` (mobile): skills marquee, 01 About with stats, How I work (scroll-lit), For recruiters, 03 Services accordion with skill groups, and 04 Kind words (built, hidden until real testimonials exist). At the end, the home page from the header to the end of Services matches the boards at every width in both themes, and all checks pass.

**Read first:** `CLAUDE.md`, `docs/ROADMAP.md`, `WEEK-1-PLAN.md`, `docs/week-1/REPORT.md`, `docs/week-1/DECISIONS.md`, `docs/week-1/BLOCKERS.md` (if it exists), and in `design/boards/`: `Home.dc.html` (sections after the hero), `HomeMobile.dc.html`, `StyleGuide.dc.html` (motion table), `canvas.json` (interactions note). Reuse Week 1 code (tokens, glass, buttons, helpers, guards); don't rebuild it.

**Branch rule:** run `gh pr view week-1 --json state,mergedAt`. If the Week 1 PR is merged, branch `week-2` from an up-to-date `main`. If not, branch `week-2` from `week-1` and say so at the top of the report.

---

## Task 0 — Week 1 follow-ups

1. Read the Week 1 PR conversation and review comments: `gh pr view week-1 --comments` and `gh api repos/{owner}/{repo}/pulls/<number>/comments`. **The owner's comments win over this plan.** Do every requested change first, one commit each, referencing the comment.
2. Resolve every item in `docs/week-1/BLOCKERS.md` that no longer needs the owner. Leave the ones that do in this week's `BLOCKERS.md`.
3. Re-run `npm run check:all` on the starting branch. Anything red is fixed before new work starts.
4. If Week 1 had to deviate from the design anywhere (DECISIONS), try again now with fresh eyes; keep the deviation only if it still can't be done, and say so in the report.

## Task 1 — Motion layer

1. Add runtime dependencies `gsap` and `lenis` (both approved in CLAUDE.md). Check the current GSAP and Lenis docs before writing code.
2. `MotionService` (`src/app/core/motion/`), browser only:
   - Loads nothing during SSR and nothing under `prefers-reduced-motion: reduce`.
   - Otherwise, after the `load` event + `requestIdleCallback` (fallback: `setTimeout` 1200 ms), `import()`s GSAP + ScrollTrigger, and Lenis **only when `(pointer: fine)`**. Exposes `ready` (signal) and helpers: `reveal(el, opts)`, `quickTo`, `scrollTo(target)`.
   - Lenis: `lerp: 0.1`, drives ScrollTrigger (`lenis.on('scroll', ScrollTrigger.update)`, GSAP ticker), stops when a modal or menu is open, respects anchor links with the sticky-header offset.
   - Listens to `prefers-reduced-motion` changes: turning it on mid-session kills Lenis and all tweens and leaves everything at its end state.
3. `pfReveal` directive (ANIM-3): fade + rise 24 px, 700 ms, `--ease`, once, when 20 % of the element is in view; optional `pfRevealStagger` (80 ms) for groups (stat cards, steps, service rows, skill groups). Rules:
   - Content is fully visible in the prerendered HTML and with JS off. The hidden start state is applied by the client **only to elements still below the viewport**. Elements already on screen are never hidden.
   - No layout shift: only `opacity` and `transform`.
   - Under reduced motion or before `MotionService.ready`: no hiding, no animation.
4. Move the Week 1 magnetic CTA onto `gsap.quickTo` once GSAP is ready (keep the rAF version as the fallback until then). Same ≤ 6 px rule.
5. Anchor navigation (header nav, "Hire me", "I'm hiring", Back to top) goes through `MotionService.scrollTo` when Lenis is active and through native smooth scrolling otherwise. The target heading ends up just below the header pill, and focus moves to the section heading.

**Required tests**

| Check | Input | Expected |
|---|---|---|
| no motion code at first paint | desktop-1440, record network | no GSAP/Lenis chunk requested before the `load` event; both requested after idle |
| touch | mobile-390 | GSAP requested after idle, Lenis never requested |
| reduced motion | `reducedMotion: 'reduce'` | neither GSAP nor Lenis requested; no element has `opacity < 1` after 2 s |
| JS off | `javaScriptEnabled: false`, load `/` | every section heading and paragraph visible (opacity 1, in layout) |
| reveal end state | scroll to bottom slowly, wait 1 s | every `[pfReveal]` element opacity 1, transform none |
| reveal never hides on-screen content | load `/` scrolled to `#about` (hash) | `#about` content visible at first frame after hydration |
| CLS while scrolling | scroll the full page, measure layout-shift | sum < 0.05 |
| anchor offset | click nav "About" (desktop), "I'm hiring" (hero) | target heading top ≥ header pill bottom + 8 px and ≤ 160 px from viewport top; focus on the heading |
| Lenis pause | desktop Chromium (fine pointer) at 700×900, open the mobile menu | Lenis stopped while open; scrolling resumes on close |
| initial JS budget | `npm run check:bundle` | still ≤ 150 KB gzipped; motion chunk reported separately in the report |

## Task 2 — Skills marquee (FR-46)

From `Home.dc.html`: full-bleed strip with hairlines top and bottom, padding 22 px, Geist Mono 14 px, +0.14em, `--muted`, gap 48 px, words separated by an amber ✦, content from `profile.marquee`.

- CSS animation `translateX(-50%)` over **45 s linear infinite**; the list is rendered twice; the second copy is `aria-hidden="true"`; the strip has an accessible name or is `aria-hidden` with the skills available in the Services skill groups (decide, log).
- Pauses on hover (whole strip); the hovered word turns `--acc`.
- Pauses when off-screen (IntersectionObserver → `animation-play-state`).
- Reduced motion: static, first copy only, clipped (`data-clip-ok`).
- **Mobile:** the `HomeMobile` board has **no marquee**. Follow the board: not rendered below 768 px. (Log in DECISIONS that the handoff note's section order lists the marquee for mobile too; the board wins under rule 1 because it is the approved drawing.)

**Required tests:** two copies, second `aria-hidden`; computed `animation-duration` = `45s`; hover → `animationPlayState === 'paused'` and the hovered word's colour = `--acc` in both themes; scrolled out of view → paused; reduced motion → no running animation; not present at 390 and 360; layout guards pass (marquee is the only `data-clip-ok`).

## Task 3 — 01 About + stats (FR-10, FR-11)

Desktop (`Home.dc.html`): 12-col, label "01 — ABOUT" span 3, right span 9: h2 52 px / 1.08 / −0.035em with the muted middle span, two bio paragraphs in two columns (17 px / 1.7, `--soft`), then **three** stat cards (radius 24, padding 32, `--s1`, number 64 px / −0.05em, amber "+" on years, label `--muted`).

Mobile (`HomeMobile.dc.html`): label, h2 (mobile copy: "I build websites that …"), **one** bio paragraph, **two** stat cards ("Years on the web", "Sites shipped"), then the How I work compact list and the For recruiters card **inside** the About section (see Tasks 4 and 5).

- All copy from `profile` with `short` variants where mobile differs (h2 lead word, bio, stat labels).
- Stats: a stat with no value is hidden (rule 6); placeholders `[X]`, `[9X]` render until the owner sends numbers.
- Reveal: heading, paragraphs, stat cards (stagger 80 ms).

**Required tests:** desktop shows 3 stat cards, mobile 2; h2 font-size 52 px at 1440 and the board's mobile size at 390; the "+" is `--acc`; a stat with `value: null` in a fixture is not rendered; layout guards; visual + design fidelity for the About crop at 390 and 1440, both themes.

## Task 4 — How I work (FR-12, FR-41)

Desktop (`Home.dc.html`): left column span 4, **sticky at top 120 px**: label "HOW I WORK", h3 "Five steps. No surprises." (40 px), progress track 4 px (`--line`) with amber fill, label "STEP n OF 5 · LIGHTS UP AS YOU SCROLL". Right column `6 / span 7`: five rows (number Geist Mono 14 px, name 26 px / −0.02em, text 16 px `--muted`), hairline between rows, padding 28 px.

- **Lighting is CSS scroll-driven** (`animation-timeline: view()`), no JS: each row goes from upcoming (opacity .4, number `--muted`) → active (opacity 1, number amber) → passed (opacity .75) as it crosses the middle of the viewport. These three opacity values are the board's.
- The progress fill width and the "STEP n OF 5" text: use a CSS scroll-driven animation where the browser supports it; the **text** may need a small IntersectionObserver (CSS can't change text reliably across browsers). If so, the IO is progressive enhancement only, and you log it in DECISIONS.
- Fallback when `animation-timeline` is unsupported or under reduced motion: all rows opacity 1, numbers amber, progress full, label "5 STEPS".
- **Mobile:** the board shows a compact list inside About: "01 **Plan** — goals and how the site earns" etc., no sticky column, no progress bar. Build that (mobile step texts are separate content).

**Required tests**

| Check | Input | Expected |
|---|---|---|
| progress mapping `stepProgress(active)` | 1 / 2 / 3 / 4 / 5 | `20%` / `40%` / `60%` / `80%` / `100%` |
| label | active 2 | `STEP 2 OF 5 · LIGHTS UP AS YOU SCROLL` |
| scroll state (Chromium) | scroll until row 2's centre is at the viewport centre | row 1 opacity 0.75, row 2 opacity 1 + amber number, rows 3–5 opacity 0.4; fill 40 %; label "STEP 2 OF 5" |
| sticky | desktop-1440, scroll through the section | left column top stays at 120 px while the rows scroll |
| fallback | Firefox if it lacks `animation-timeline`, and reduced motion in Chromium | all rows opacity 1, progress 100 %, label "5 STEPS" |
| mobile | 390 | compact list of 5, no sticky column, no progress bar |
| design fidelity | drive to "step 2 of 5" state, compare with board crop | ≤ 3 % diff, style parity exact |

## Task 5 — For recruiters (FR-37)

Desktop (`Home.dc.html`, `#recruiters`): glass card, radius 32, padding 40, 12-col: label "FOR RECRUITERS" + h2 "Everything you need in 10 seconds." (36 px) span 4; facts 2×2 (key Geist Mono 11 px +0.12em `--muted`, value 500 weight) span 5; buttons span 3: "Download resume ↓" (primary 52 px) and "Copy email" (glass 52 px).

Mobile: inside the About section, glass card with the label, the 4 facts (mobile short values), and **only** "Download resume ↓" (the board has no Copy email here; Copy email lives in Contact on mobile).

- `ClipboardService` (shared, reused by Contact and ⌘K later): copies `SITE.email`; the button label changes to "Copied ✓" for 2 s with an `aria-live="polite"` announcement "Email copied"; fallback when the Clipboard API is unavailable: select-and-copy, and if that fails show the email as text. The temporary label is not on the board; it's the required feedback (log as an addition, not a deviation).
- Resume link: `SITE.resumeUrl`, `download` attribute. Until the owner sends the PDF, it points to `/resume.pdf` and the build ships no file. Add it to "Must fill before launch"; the link checker treats this one URL as a known placeholder.
- Hero "I'm hiring ↓" now lands here (Task 1 anchor rules).

**Required tests:** facts render from content (4); click "Copy email" (Chromium with clipboard permission) → clipboard text equals `SITE.email`, label "Copied ✓", live region text "Email copied", label restored after 2 s (fake timers); clipboard API missing (stubbed) → email shown as text; mobile shows no Copy email button in this card; "I'm hiring" focuses the recruiters heading; layout guards; design fidelity both widths and themes.

## Task 6 — 03 Services accordion + skill groups (FR-13, FR-14, FR-15, FR-40)

Desktop (`Home.dc.html`, `#services`): label span 3 + h2 "What I can build for you" (64 px) span 9; rows with hairlines. Each row: big number (72 px / 0.9, −0.05em; open row amber, closed rows `--line`), name 40 px / −0.03em, one-line outcome (closed: `--muted` under the name), round glass toggle 44 px showing "−" or "+". Open row content: outcome (18 px), then three cards (radius 20, padding 22, `--s1`): WHAT YOU GET (list joined by " · "), TYPICAL TIMELINE (34 px), STARTING FROM (34 px) + "Start this project" (primary 44 px) → `#contact`. Then the four skill groups in 4 columns (name 15 px 600, items Geist Mono 14 px / 1.9 `--muted`).

Mobile (`HomeMobile.dc.html`): rows with number + name on one line, toggle on the right; open row shows WHAT YOU GET line, then TIMELINE and FROM in two small cards, **no "Start this project" button**; skill groups stacked with the mobile item lists.

- Accordion behaviour: **one row open at a time**; the first row is open on load (board state); clicking the open row closes it (all closed allowed). Each header is a real `<button aria-expanded aria-controls>`; panels are `role="region"` with `aria-labelledby`. Keyboard: Enter/Space toggle; Tab order natural.
- Open/close animation: height via a `grid-template-rows: 0fr → 1fr` transition (300 ms `--ease`; it's the one allowed non-transform animation because content height is unknown; log it) + content fade. None under reduced motion.
- Starting price is optional: the STARTING FROM card is hidden when `price` is missing; the remaining two cards then share the row.
- Row hover: `--s2` background (board `.row:hover`).
- Content: `profile.services` (name, outcome, includes[], timeline, price?, mobile short name) and `profile.skills` (desktop and mobile item lists).

**Required tests**

| Check | Input | Expected |
|---|---|---|
| initial | load | row 01 `aria-expanded="true"`, rows 02–04 `false` |
| open another | click row 03 | 03 open, 01 closed (only one open) |
| close all | click row 03 again | all four closed |
| keyboard | focus row 02 header, press Space, then Enter | opens, then closes |
| number colour | open row / closed row | `--acc` / `--line` |
| no price | fixture service without `price` | STARTING FROM card absent, no empty space, layout guards pass |
| CTA | click "Start this project" | lands on `#contact` (placeholder anchor until Week 4; logged) |
| mobile | 390 | no "Start this project" button; TIMELINE + FROM cards visible in the open row |
| reduced motion | toggle row | state changes instantly, no transition |
| design fidelity | row 01 open (default), 1440 and 390, both themes | ≤ 3 % diff, style parity exact (numbers, names, cards, toggles) |

## Task 7 — 04 Kind words (FR-48), built but hidden

Desktop (`Home.dc.html`): `--s1` band, label "04 — KIND WORDS", h2 "What clients say" (52 px), logo row (right), two quote cards (radius 28, padding 36, `--bg`, quote 24 px / 1.4 with amber curly quotes, avatar circle 44 px, name + role). Mobile: label + one quote card, caption "Name · Role, Company".

- Renders only when `profile.testimonials.length >= 1`; logos only when `profile.logos.length >= 1`. Today both are empty, so the section is **absent from the DOM** (not just hidden) and the nav/order stays correct.
- Each testimonial requires `name`, `role`, `company`, `quote`; optional `photo`, `link`; a build-time check fails if a testimonial is marked `source: 'placeholder'` while `NODE_ENV=production` (rule 6).
- Tests use `tests/fixtures/content/testimonials.ts` to render it.

**Required tests:** production build → no `04 — KIND WORDS` text in `dist/index.html`; fixture build/run → section renders with 2 quotes on desktop, 1 on mobile; logos hidden when the list is empty; design fidelity with fixtures (board placeholder copy) at both widths and themes; axe: `<figure>`/`<blockquote>`/`<figcaption>` semantics.

## Task 8 — Content drafts

Week 2 adds copy that's already on the boards (use it verbatim, brackets included) plus anything the boards don't show: `aria-label`s, live-region messages, the marquee's accessible name, alt texts. Everything you write yourself gets `reviewed: false` and a line in `docs/CONTENT-REVIEW.md`. Don't invent numbers, prices, timelines or client names; keep the board placeholders.

## Task 9 — Checks and handover

1. `npm run design:refs` (regenerate section PNGs for the new sections), then `npm run check:all` green.
2. Full-page design comparison of the home page from the header to the end of Services at 390 and 1440 in both themes, with the site driven into the board state (Work section not built yet: compare only up to the Work section, and from Recruiters to the end of Services).
3. Lighthouse mobile on `/`: all four ≥ 90; LCP, CLS, TBT; initial JS gzipped and the size of the motion chunk.
4. Look at every new section's screenshots at 360, 390, 768, 1280, 1440, 1920 in both themes yourself. Pay special attention to 768–1023 px: if the desktop 12-column layouts are cramped there (layout guards fail or text wraps badly), use the mobile structure up to 1023 px and log the breakpoint in DECISIONS.
5. `docs/week-2/REPORT.md` (format in CLAUDE.md 2) with `compare/` side-by-sides, `DECISIONS.md`, `BLOCKERS.md`.
6. Proposed Week 3 scope (default: ROADMAP week 3, Work).
7. `git push -u origin week-2` → `gh pr create --base <main or week-1 per the branch rule> --head week-2 --title "Week 2: Intro sections + motion layer" --body-file docs/week-2/REPORT.md`. Do not merge.

## Not in Week 2

The Work section, project pages, Notes, Contact, ⌘K menu, the animated avatar behaviours (eyes, smile, look-toward), share images, deployment.

## Owner actions this week

- Replace `.claude/settings.json` with the updated one from this week's pack (it adds the `week-2` push rules).
- Optional now, needed by Week 3: the reference photo for the avatar and your real project material (see ROADMAP).

## Prompt to start Claude Code (paste once)

```
Read CLAUDE.md and WEEK-2-PLAN.md completely, then docs/week-1/REPORT.md, DECISIONS.md and BLOCKERS.md,
and the design boards the plan lists. Work in fully autonomous mode as CLAUDE.md section 2 describes:
apply the branch rule, do Task 0 first (my PR comments win over the plan), then complete Tasks 1–9 in
order without stopping to ask me anything. For every task, build it, write and run all the required
tests, look at the screenshots yourself, fix every failure (max 3 honest attempts per failure, then log
it in docs/week-2/BLOCKERS.md and continue), and commit. Never weaken a test, never push to main, never
merge, never deploy. Finish with check:all green, the report, the branch pushed and one PR open for my review.
```
