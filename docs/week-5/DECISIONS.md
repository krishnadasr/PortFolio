# Week 5 — Decisions

Each entry: what, why, how to undo.

## Task 0 — Testing cadence + follow-ups

0. **Branch:** the Week 4 PRs (#6, #7) are merged. The only PR comment is "merge" on #6; there are no review or line comments. `week-5` branches from an up-to-date `main` (`31e022e`) and carries the one Week 4 commit that wasn't in the merged PR: `d2010a5`, the roadmap update that moves hardening to Week 6.
1. **`npm run check:fast`** (owner decision 2026-12-09, recorded in CLAUDE.md §2, §4, §9.0, §12): lint → content → typecheck → unit (app + scripts) → production build with prerender → smoke. The smoke run is `playwright.smoke.config.ts`: the full config with only the production server and the `desktop-1440` and `mobile-390` projects. `tests/smoke/smoke.spec.ts` loads every route in `sitemap.xml`, plus an unknown path for the 404 page, in the dark theme. It checks that there are no console errors or warnings, that there's no horizontal overflow before or after scrolling to the end, and that the skip link, header, `main`, exactly one `h1` and the footer are present. First timing: **82 s** on this machine. *Undo:* remove the script and the config. Nothing else depends on them.
2. **`npm run typecheck`** is new: `tsc` over the app, the app specs and a new `tsconfig.tools.json` (scripts, functions, Playwright tests, configs). It found 3 type-only errors in existing tests: a tuple widened to `number[]` in `project.spec.ts`, and an `Event` that is a `TransitionEvent` in `avatar.spec.ts`. They're fixed with `as const` and a cast. No assertion changed.
3. **CI split:**
   - `fast` (ubuntu, `check:fast`) runs on every push and PR.
   - `full` (the old `check` job, unchanged, Windows, because the baselines are Windows-rendered) and `lighthouse` (unchanged) run on `workflow_dispatch` and on PRs labelled `full-test`. `pull_request` now also fires on `labeled`, so adding the label starts them.
   - No step was removed. *Undo:* drop the two `if:` lines.
4. **Contact success card (Week 4 question):** kept as built. The card keeps the left column's height, so nothing jumps when the form is swapped out. Closed.
5. **Inbox:** `content/projects/_inbox/` doesn't exist, so there was nothing to import.
