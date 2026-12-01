# Week 1 build plan — Foundations + Hero

Phase: Develop · Mode: **autonomous** (no stops between tasks) · Owner review: once, at the PR

**Goal of the week:** a production-grade Angular 22 SSG repo with the complete automated test harness (layout guards, visual, design fidelity, motion, a11y, Lighthouse, bundle, SEO), the Ink & Amber design system in both themes, the full page shell (header pill, mobile menu, theme switch, footer) and **one complete vertical slice: the Hero**, matching `design/boards/Home.dc.html` and `HomeMobile.dc.html` at 390 and 1440 px in both themes.

**Read first:** `CLAUDE.md` (all of it), `docs/ROADMAP.md`, `design/boards/StyleGuide.dc.html`, `design/boards/Home.dc.html`, `design/boards/HomeMobile.dc.html`, `design/boards/MobileMenu.dc.html`, `design/boards/canvas.json` (the `interactions` note).

**Branch:** `main` holds only the owner's starter commit (CLAUDE.md, plans, design/, .claude/). Create `week-1` from `main` and do all work there.

---

## Task 0 — Scaffold the repo

1. Check the current Angular 22 docs (angular.dev) for `ng new` flags, SSR/prerender config, zoneless and Vitest setup before running anything.
2. Scaffold Angular 22 into a temporary folder (`ng new portfolio --style=scss --ssr --routing --skip-git`, zoneless, Vitest), then move it into the repo root **without overwriting** `CLAUDE.md`, `WEEK-*-PLAN.md`, `docs/`, `design/`, `.claude/`.
3. Configure: all routes `RenderMode.Prerender` (static output); hydration with event replay; strict TypeScript and strict templates; `OnPush` default via schematics config; path aliases `@core`, `@shared`, `@content`.
4. Quality: angular-eslint, Prettier, Stylelint (SCSS standard + rule banning colour literals outside `src/styles/`), husky + lint-staged (lint + format on commit), `.editorconfig`, `.nvmrc` (Node LTS supported by Angular 22).
5. Install devDependencies listed in CLAUDE.md section 3 for testing (Playwright + browsers, `@axe-core/playwright`, `pixelmatch`, `pngjs`, `@lhci/cli`) and fonts (`@fontsource-variable/geist`, `@fontsource-variable/geist-mono`). Runtime deps this week: none beyond Angular (`gsap`/`lenis` arrive in Week 2).
6. `npm` scripts exactly as CLAUDE.md section 4 (stub `content`, `check:seo` with real logic for what exists).
7. GitHub Actions `ci.yml` on push and PR: install → lint → unit → build → e2e (all projects) → visual → design → lhci → bundle → seo. Cache Playwright browsers. Upload Playwright report and diff images as artifacts.
8. `.gitignore`: `dist/`, `src/generated/`, `test-results/`, `playwright-report/`, `.lighthouseci/`, `.env*` (except `.env.example`).

**Done when:** `npm run build` prerenders `/` and `/404`, `npm test` and `npm run lint` pass on a hello page, CI file is valid.

## Task 1 — Design reference pipeline + test harness

1. `npm run design:refs`:
   - runs `node design/tools/render-boards.mjs` (already in the repo; renders every board to plain HTML in `design/reference/html/` with `manifest.json`);
   - `design/tools/shoot-references.ts` (Playwright) screenshots each rendered page at its manifest width, `reducedMotion: 'reduce'`, after `document.fonts.ready`, full page → `design/reference/png/<file>.png`; also one PNG per section (locate sections by `id` where present, otherwise by heading text; header and footer by tag).
   - Commit the PNGs.
2. `playwright.config.ts` with the 8 projects from CLAUDE.md 9 and `webServer: npm run serve:dist`. A `theme` fixture (dark | light via `localStorage` before navigation) so every spec runs in both themes. A `freeze` helper: fixed clock (`2026-12-01T23:28:00+05:30`), speed proof stubbed to 600 ms.
3. `tests/helpers/layout-guards.ts` implementing every check in CLAUDE.md 9.1, with **self-tests**: a fixture HTML page per rule that must fail (overlapping text, clipped text, horizontal overflow, 30 px touch target, image without dimensions) and one clean page that must pass. The guard is only trusted once its self-tests pass.
4. `tests/helpers/compare.ts`: pixel diff with `pixelmatch` (threshold 0.1) returning ratio + diff PNG + side-by-side PNG; style-parity function comparing computed styles of text-matched elements between two pages (tolerances per CLAUDE.md 9.5).
5. `scripts/check-bundle.ts` (gzip initial chunks from the build stats, fail > 150 KB) and `.lighthouserc.json` (mobile preset, 3 runs, assertions from rule 3).

**Required tests**

| Test | Input | Expected |
|---|---|---|
| guard self-test: overlap | two absolutely positioned paragraphs, 10 px intersect | fails, names both elements |
| guard self-test: overlap allowed | same, ancestor `data-overlap-ok` | passes |
| guard self-test: clipping | `overflow:hidden; width:100px` with 300 px of text | fails |
| guard self-test: overflow | 500 px wide block at 360 px viewport | fails |
| guard self-test: touch target | 30×30 button, touch project | fails |
| guard self-test: clean page | well-formed page | passes |
| compare self-test | identical PNGs | ratio 0 |
| compare self-test | one PNG with a 100×100 red square on 1000×1000 | ratio 0.01 (±0.001) |
| references | `npm run design:refs` | 12 HTML + 12 full PNGs + section PNGs; no `{{`, `<sc-` or `<dc-import` left |

## Task 2 — Design tokens, themes, fonts, glass

1. `src/styles/` partials exactly per CLAUDE.md 6 (tokens, themes, type, spacing, radius, glass mixin with both fallbacks, motion tokens, breakpoints, global reduced-motion rule, focus ring, selection colour amber).
2. Theme bootstrap: inline script in `index.html` (hash it for the CSP) applying `data-theme` before paint; `ThemeService` (signal) with `resolveTheme(saved, systemPrefersDark)`, `toggle(originX, originY)` using `document.startViewTransition` with a circle `clip-path` reveal from the toggle (500 ms, `--ease`), cross-fade 250 ms fallback, no transition under reduced motion; persists to `localStorage`; listens to system changes only when nothing is saved.
3. Fonts: copy Geist and Geist Mono variable latin woff2 into `public/fonts/`, `@font-face` with `font-display: swap`, `<link rel="preload">` for Geist only.
4. Ambient amber glow (board: 720 px radial, top −220 / right −160, `pointer-events: none`, `aria-hidden`).

**Required tests**

| Function / check | Input | Expected |
|---|---|---|
| `resolveTheme` | saved `'light'`, system dark | `'light'` |
| `resolveTheme` | saved `'dark'`, system light | `'dark'` |
| `resolveTheme` | saved `null`, system dark | `'dark'` |
| `resolveTheme` | saved `null`, system light | `'light'` |
| `resolveTheme` | saved `'blue'` (invalid), system light | `'light'` |
| `resolveTheme` | saved `null`, system unknown (`matchMedia` unsupported) | `'dark'` |
| no flash | load `/` with saved light, screenshot first frame | background `#F7F6F3` |
| tokens | computed `--bg` on `<html>` dark / light | `#0B0B0D` / `#F7F6F3` |
| glass fallback | emulate `prefers-reduced-transparency: reduce` (or `@supports` off) | header pill `backdrop-filter: none`, background = `--s2` |
| contrast | axe both themes | 0 colour-contrast violations |

## Task 3 — Content model

`src/content/types.ts`, `site.config.ts`, `profile.ts` per CLAUDE.md 8, filled with the **board copy verbatim** (`[Your Name]`, `YN` monogram, role line with the "fast, revenue-ready websites" and "earn." highlight spans modelled as structured parts, badge text — desktop "Open to freelance projects & full-time roles", mobile "Open to freelance & full-time" — marquee words, steps, facts, services, skills, links, Now line). Content parts that the boards render differently on mobile get a `short` variant. Add `docs/CONTENT-REVIEW.md` listing every placeholder.

**Required tests:** profile satisfies the types (compile-time); a unit test asserting there is exactly one source for name/domain (`SITE`) and that `profile` contains no hard-coded domain; snapshot of the role-line parts.

## Task 4 — Layout shell

Build from `Home.dc.html` (header, footer), `HomeMobile.dc.html` (mobile header) and `MobileMenu.dc.html`:

1. **Header pill** (sticky, top 16 px, max-width 1160 px, glass): monogram + name, nav About · Work · Services · Notes · Contact with **scroll-spy** active pill, Search ⌘K button (built and visible as drawn; it emits `openCommandMenu`, which does nothing until the menu ships in Week 4 — log this in DECISIONS), theme toggle (moon/sun icon), Hire me (primary, 40 px). After 80 px of scroll the header gains its scrolled state (FR-2) — take the visual difference from the boards; if the boards show only one state, keep the look and only add the state class, and log it.
2. **Mobile header** (390 board): monogram + name, search, theme, hamburger (dark circle). **Mobile menu** overlay per `MobileMenu.dc.html`: opens from the hamburger, closes on link tap, close button and Esc, traps focus, restores focus, locks body scroll, `aria-expanded`/`aria-controls`.
3. **Skip link** to `#main`.
4. **Footer** (all of it): Now line glass pill (NOW · Building · Learning · Reading from content), 160 px name in `--s2`, © year (automatic) + "Built with Angular" + ⌘K hint, links Privacy · GitHub · LinkedIn · Back to top (smooth scroll to top, focus to skip link target).
5. Routes: `/` (home), `/privacy` and `**` → not-found stubs (full pages in Week 4).

**Required tests**

| Function / check | Input | Expected |
|---|---|---|
| `isScrolled(y)` | 0 / 79 / 79.5 / 80 / 400 | false / false / false / true / true |
| scroll-spy | scroll so `#about` top is at 30 % of viewport | "About" has `aria-current="true"` |
| mobile menu | tap hamburger → press Esc | opens; closes; focus back on hamburger |
| mobile menu | Tab ×20 while open | focus never leaves the menu |
| footer year | clock frozen 2026-12-01 | "© 2026" |
| theme toggle | click in dark | `data-theme="light"`, persists after reload |
| layout guards | all projects × both themes | pass |
| design fidelity | header + footer sections vs `Home.<theme>` and `HomeMobile.<theme>` | pass (≤ 3 % diff, style parity exact) |

## Task 5 — Hero (the vertical slice, complete)

Build exactly from `Home.dc.html` (desktop 12-col: text span 7, avatar span 5, padding 96/64, gap 40) and `HomeMobile.dc.html` (stacked: badge, h1, role line, full-width CTAs, speed proof, avatar card below).

1. Availability badge (glass, live dot pulse 2.4 s) — text from content, desktop vs mobile variant.
2. `<h1>` name (112 px desktop / board size on mobile, line break as drawn), role line with highlight spans (`--text`, `--acc`).
3. CTAs: "Hire me for a project →" (primary 56 px, **magnetic** ≤ 6 px on fine pointer, rAF + lerp, no library) → `#contact`; "I'm hiring ↓" (glass) → `#recruiters` (section arrives Week 2; anchor target placeholder logged).
4. **Speed proof (FR-34):** dashed pill with bolt icon, "THIS PAGE LOADED IN **0.6 s** · MEASURED IN YOUR BROWSER" (mobile: "LOADED IN 0.7 s · YOUR BROWSER" pattern). Value = `loadEventEnd − startTime` of the navigation entry (after `load`; fall back to `domContentLoadedEventEnd`), formatted by `formatLoadTime`. The pill is prerendered with `visibility: hidden` (its space is reserved, so no CLS) and revealed once the value is read; if `formatLoadTime` returns `null` it stays hidden.
5. GITHUB ↗ · LINKEDIN ↗ links (from `SITE`).
6. **Avatar card:** aspect 1 / 1.05, radius 36, `--s1`, dot grid `radial-gradient(var(--grid-dot) 1px, transparent 1px) 22px`, hairline. **Static SVG avatar** from the board in `src/app/avatar/` — dark: glasses + waving arm; light: sunglasses, no wave (FR-36, on every size). CSS float 6 s, blink 4.5 s, wave 4 s exactly as the board keyframes; `role="img"` with an `aria-label` from content. Component API ready for Week 4 (`state`, `lookAt` inputs, no-op now).
7. Floating glass chips `<angular />`, `Lighthouse 100`, `LCP 0.9s ✓` at the board positions (float/float2), marked `data-overlap-ok` on the card wrapper. These are design decoration but state facts: render them from content flags so they can be switched off if the real scores differ (log in DECISIONS).
8. **Hero rise (ANIM-1):** CSS only, 800 ms `--ease`, 80 ms stagger, from `translateY(28px)` + opacity; badge → h1 → role line (+ avatar) → CTAs → speed proof; total ≤ 1.2 s. The h1 must not delay LCP beyond budget: if the LCP test fails, switch the h1 to a transform-only mask reveal and log it.
9. Everything static under reduced motion.

**Required tests**

| Function / check | Input | Expected |
|---|---|---|
| `formatLoadTime(ms)` | 640 | `"0.6 s"` |
|  | 649 | `"0.6 s"` |
|  | 650 | `"0.7 s"` |
|  | 999.9 | `"1.0 s"` |
|  | 1250 | `"1.3 s"` |
|  | 1949 | `"1.9 s"` |
|  | 50 | `"0.1 s"` |
|  | 30000 | `"30.0 s"` |
|  | 30001 / 0 / −5 / NaN | `null` (pill hidden) |
| magnetic | pointer 100 px right of CTA centre, desktop | translate ≤ 6 px, > 0 px |
| magnetic | touch project | no transform |
| CTA links | click primary / secondary | URL hash `#contact` / `#recruiters` |
| above the fold | 390×844 and 1440×900 | badge, h1, role line, both CTAs, speed proof fully visible |
| LCP / CLS | desktop-1440, 3 loads | LCP < 2.0 s each; CLS < 0.05 |
| motion end state | after 1.5 s | all hero items opacity 1, transform none |
| reduced motion | `reducedMotion: 'reduce'` | no running animations in hero/avatar/chips |
| avatar theme | dark / light | glasses + wave group / sunglasses, no wave |
| layout guards | all projects × both themes | pass |
| visual | hero at 390 and 1440, both themes | baselines created and stable across 3 runs |
| design fidelity | hero vs `Home.<theme>` / `HomeMobile.<theme>` hero crops | ≤ 3 % diff; style parity exact for badge, h1, role line, CTAs, speed proof, chips |
| a11y | axe both themes | 0 violations |

## Task 6 — Checks and handover

1. `npm run check:all` green.
2. Lighthouse mobile on `/`: all four ≥ 90 (target 95+); record LCP, CLS, TBT, initial JS gzipped.
3. Open and inspect every screenshot of header, hero, footer, mobile menu at 360, 390, 768, 1280, 1440, 1920 in both themes; fix anything off.
4. Write `docs/week-1/REPORT.md` (format in CLAUDE.md 2) with `docs/week-1/compare/` side-by-sides, `DECISIONS.md`, `BLOCKERS.md` (if any).
5. Propose Week 2 scope (default: ROADMAP week 2).
6. `git push -u origin week-1` → `gh pr create --base main --head week-1 --title "Week 1: Foundations + Hero" --body-file docs/week-1/REPORT.md`. Do not merge.

## Not in Week 1

GSAP, Lenis, section reveals, any section below the hero (marquee onward), ⌘K menu, contact form, projects, notes, animated avatar behaviours, share images, deployment.

## Owner actions before starting (one time)

1. Create an empty private GitHub repo `portfolio`, clone it, and copy in this starter pack: `CLAUDE.md`, `WEEK-1-PLAN.md`, `docs/`, `design/`, `.claude/settings.json`. Commit to `main` and push.
2. `gh auth login` once on your machine so Claude Code can push the branch and open the PR.
3. Start Claude Code in the repo with edits auto-accepted: `claude --permission-mode acceptEdits`, then paste the prompt below.

## Prompt to start Claude Code (paste once)

```
Read CLAUDE.md and WEEK-1-PLAN.md completely, then docs/ROADMAP.md and the design boards they list.
Work in fully autonomous mode as CLAUDE.md section 2 describes: create branch week-1 from main and
complete Tasks 0–6 in order without stopping to ask me anything. For every task, build it, write and
run all the required tests, look at the screenshots yourself, fix every failure (max 3 honest attempts
per failure, then log it in docs/week-1/BLOCKERS.md and continue), and commit. Never weaken a test,
never push to main, never merge, never deploy. Finish with check:all green, the report, the branch
pushed and one PR open for my review.
```
