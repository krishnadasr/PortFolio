# Week 5: Remaining development

`week-5` branches from an up-to-date `main` (`31e022e`), because the Week 4 PRs #6 and #7 are merged. Their only comment was "merge" on #6. The branch also carries `d2010a5`, the roadmap commit that moves hardening to Week 6.

This week was **development only** (your decision, 2026-12-09). Each task passed `npm run check:fast`. The heavy suites didn't run, and no screenshot baseline was updated.

## 1. What was built

| Task | What | IDs |
|---|---|---|
| 0 | `npm run check:fast` (lint → content → placeholder report → typecheck → unit → build → smoke). The smoke run (`tests/smoke/`) covers desktop-1440 and mobile-390, dark, on every route. New `npm run typecheck` (app, specs and a new `tsconfig.tools.json`). The cadence is recorded in CLAUDE.md §2, §4, §9.0 and §12. CI is split into a `fast` job (every push and PR) and `full` + `lighthouse` jobs (manual dispatch, or the `full-test` label), with no step removed. The contact success card is kept as built. | — |
| 1 | **`content/owner.yml`**: one commented file for everything about you. It's validated with errors that name the field and generated into a typed module. `site.config.ts` and the owner part of `profile.ts` re-export it, and every value deep-equals Week 4. **`npm run content:import`**: each `_inbox/<folder>` becomes a project, with an 8 s peek (VP9 + H.264, about 1 MB), a 1080p walkthrough with a poster, and AVIF/WebP screenshots. Your originals are moved, never deleted. Plus `content/HOW-TO-ADD-CONTENT.md`. | FR-28, §8 |
| 2 | The Cloudflare Web Analytics beacon (cookie-free, after idle, only with a token) and **conversion events**: `AnalyticsService.track()` sends a beacon to `functions/api/event.ts`, which checks an allow-list of 12 events and writes to Analytics Engine `EVENTS`, with no personal data. It's off under GPC and never blocks a click. Every event is wired to its UI. `docs/ANALYTICS.md` has the weekly SQL. The privacy text gained one sentence. | CONV-2, CONV-3 |
| 3 | The final `_headers`: the planned CSP, HSTS without preload, COOP, Permissions-Policy, and one `Cache-Control` rule per path. `_redirects`. Pages are flattened to `<route>.html`, so Cloudflare serves the canonical no-slash URLs, with `/x/ → /x` redirects. `/resume` and `/.well-known/security.txt` are generated. | §11 |
| 4 | Favicon set from the monogram: SVG with a light/dark query, ICO, 32 px, apple-touch, and 192/512 maskable. `manifest.webmanifest`, `theme-color` per scheme, sitemap `lastmod` from git, and optional Google/Bing verification tags. | SEO |
| 5 | `docs/DEPLOY.md` (Pages, env vars, bindings, Turnstile, domain, `www` → apex, WAF, rollback) and the first draft of `docs/LAUNCH-CHECKLIST.md`. | — |
| 6 | **`npm run content:check`**: every placeholder, by file and field, grouped "Blocks launch" / "Nice to have". It writes `docs/PLACEHOLDERS.md`; `--strict` exits 1 while anything blocks. | — |
| 7 | Avatar likeness from the owner's photo, added after the PR opened (`docs/avatar/LIKENESS.md`, DECISIONS #43). | — |

## 2. Fast-check results (last run, `63806f5` + docs)

| Check | Result |
|---|---|
| Lint (ESLint, Stylelint, Prettier) | clean |
| Typecheck (app, specs, scripts/functions/tests) | clean |
| Unit, app (Vitest) | **184 passed** (175 last week); `core/` + `content/` lines **98.0 %** |
| Unit, scripts + functions | **98 passed** (58 last week); lines **95.3 %** |
| Build + prerender | 10 pages (9 in the sitemap, plus 404), flattened; CSP hash ok |
| Smoke (desktop-1440 + mobile-390, dark, every route + 404) | **22 passed**, about 80 s for the whole `check:fast` |
| Bundle / SEO (cheap, run as a sanity check) | **118.0 KB** gz initial JS (budget 150) · 10 pages, 0 SEO errors |

**Full suite on CI (started, not awaited):** [run 48375614166](https://github.com/krishnadasr/PortFolio/actions/runs/48375614166) (`full` + `lighthouse` on `6a615a4`). Week 6 Task 0 starts from its results.

**What the fast checks caught this week, all fixed at the root:**
- The project pages logged a 404 from the new `/api/event` beacon, because the static test server has no Pages Function. `serve-dist` now answers like the function without its binding (#21).
- A timing-only unit test (magnetic spring-back) failed once under load. It now polls for the same end state (#15).
- Three type errors in existing tests surfaced with the new typecheck (#2).

## 3. Re-baseline list for Week 6

`docs/week-6/REBASELINE-LIST.md`: one intended visual change, the `/privacy` Analytics paragraph's new sentence. Nothing else should change pixels. The icons and manifest don't appear in screenshots, and the page flattening changes no HTML.

## 4. Placeholders (`npm run content:check`)

**51 block launch, 7 nice to have.** The full list is in `docs/PLACEHOLDERS.md`. In short:
- `owner.yml`: name, city, bio, stats, recruiter facts, Now line, services, email, reply time, Cal.com, GitHub, LinkedIn, WhatsApp, domain, the provider names, and the Turnstile test key;
- the missing `public/resume.pdf`;
- the 6 placeholder projects;
- bracketed board copy in `profile.ts`: the privacy date and texts, and the budget hint.

Nice to have: the analytics token, video host, verification tokens, testimonials, logos and budgets.

## 5. Decisions and blockers

`docs/week-5/DECISIONS.md` #0–44. The ones worth your eye:
- **#7:** `owner.yml` holds only *your* content. The board UI copy (labels, buttons, form errors) stays in `profile.ts`.
- **#10:** imported images use the app's existing 800/1600 widths, not the plan's 640/1024/1600. Every `srcset` already expects those two.
- **#11:** an import with details missing stays `placeholder: true` (the schema needs a real year otherwise). A complete `project.yml` gives `placeholder: false`.
- **#23:** pages are served as `<route>.html`. That's the only way Cloudflare serves the no-slash canonical URLs without a redirect on every visit.
- **#25:** `interest-cohort` was dropped from Permissions-Policy (Chrome logs an error for it). HSTS has no `preload` yet.
- **#30:** in light browser tabs, the SVG favicon uses the darker `--acc` tile; the amber tile is about 1.7:1 on white.
- **#37:** one WAF rule covers `/api/contact` and `/api/event`, because the free plan allows one.
- **#44:** the CI concurrency group includes the event type, so a push doesn't cancel an on-demand full run.
- New devDependencies: `yaml` and `sharp`. No runtime dependency was added.

**Blockers:** none new (`docs/week-5/BLOCKERS.md`). Week 4's #1 (event-replay click loss) and #2 (WebKit crash) are untouched, as planned for Week 6. One local leftover is noted there for you: a git-ignored folder with the importer's trial clips.

**Content I wrote, `reviewed: false`** (`docs/CONTENT-REVIEW.md`): the `owner.yml` comments, the how-to, the importer's placeholder text, and the privacy sentence about event counts.

## 6. Your to-do list

1. **Content:** fill `content/owner.yml` (every `[bracket]`), drop projects into `content/projects/_inbox/<name>/` (peek, walkthrough, screenshots, optional `project.yml`) and add `public/resume.pdf`. Then run `npm run content:import && npm run build`, and check `npm run content:check`. The steps are in `content/HOW-TO-ADD-CONTENT.md`.
2. **Photo** for the avatar likeness, sent in chat (it never enters the repo).
3. **Accounts for Week 6:** Cloudflare (Pages, Turnstile, Web Analytics + Analytics Engine), Resend, and the domain. Follow `docs/DEPLOY.md`.
4. **Decide later:** HSTS preload (`docs/LAUNCH-CHECKLIST.md` §4).
5. Replace `.claude/settings.json` with this week's pack version (from the plan), if you haven't.

**Next week (Week 6):** start from the full CI run above, fix everything it finds, re-baseline exactly the list in §3, write the e2e specs for this week's features, swap in your real content, then run `content:check --strict` and the launch gates in `docs/LAUNCH-CHECKLIST.md` §5.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
