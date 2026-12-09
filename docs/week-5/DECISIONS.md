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

## Task 1 — Owner content in one file + project importer

6. **`content/owner.yml` → `src/generated/owner.ts`.** `scripts/owner.ts` validates the YAML with zod. Unknown fields are errors, so a typo can't vanish silently, and every message names the field (`owner.yml: email must be a valid email`, `owner.yml: services[1].name is required`). A value in `[brackets]` passes validation as a placeholder; `content:check` (Task 6) lists those. The generated module is TypeScript typed as `Owner`, so `ng build` typechecks it. `build-content.ts` writes it first, then imports everything that depends on it.
7. **What moved and what stayed.** `site.config.ts` is now a one-line re-export of `OWNER.site`. `profile.ts` takes every owner field from `OWNER.profile`: name lines, monogram, badge, role lines, bio, stats, recruiter facts, Now line, skills strip, skill groups, services, budgets, the reply time in three Contact strings, testimonials and logos. The **board UI copy** (section labels, button text, form errors, ⌘K labels) stays in `profile.ts`. That copy is the design's, not the owner's, and it isn't in the plan's field list. `testimonials.ts` stays the file that the `fixtures` build swaps, and it reads from `OWNER`. Components didn't change. *Proof:* `scripts/owner.spec.ts` deep-equals every generated value with a snapshot of the Week 4 `PROFILE` and `SITE` (`tests/fixtures/content/profile-snapshot.json`), built from a frozen copy of today's placeholder file. So the test keeps working after the owner fills the real one.
8. **Role-line markup:** `*bright*`, `==amber==` and `{desktop only}`. It's the smallest syntax that covers the board's three tones and the desktop-only "and web apps".
9. **New devDependencies: `yaml`** (parses owner.yml and project.yml, and writes front matter) **and `sharp`** (named in the plan). Neither ships to the browser.
10. **Image widths: 800 and 1600, not the plan's 640/1024/1600.** Every `srcset` in the app, plus `mediaFiles()` and the media check, expect `<src>-800|1600.avif|webp` (`IMAGE_WIDTHS`, week-3). The importer writes exactly that contract, so imported projects render with no app change. Adding widths would change the app's `srcset` and the visual baselines. That's out of scope for a development-only week. *Undo:* change `IMAGE_WIDTHS` and the two `srcset` builders together.
11. **An import with missing details stays `placeholder: true`.** The plan says `placeholder: false`, but the project schema only accepts `year: '[YEAR]'` on placeholder projects. Without a `project.yml`, the importer has no year, so `placeholder: false` would fail the build right after the import. The rule is: any bracket left in the front matter means `placeholder: true` (the production build warns; `STRICT_CONTENT=1` and `content:check --strict` fail). A complete `project.yml` gives `placeholder: false`. Either way: `reviewed: false`, media filled in, and metrics only if given.
12. **Walkthrough captions:** the schema requires a captions file. With no `.vtt` in the folder, the importer writes a one-cue stub, `[Captions to write before launch]`, which `content:check` lists. The walkthrough's poster frame (at 1 s) becomes the card poster unless there's a `poster.*` file. The schema has no separate walkthrough poster, and the walkthrough player uses `media.poster`.
13. **Peek encoding:** first 8 s, no audio, max 1280 px wide. VP9 starts at CRF 34 and H.264 (`-preset veryfast`) at CRF 28, each raised in steps of 3–4 until the file is ≤ 1 MB, with a warning if it's still > 1.5 MB. Trial on a synthetic 12 s 1080p clip: WebM 0.80 MB, MP4 0.66 MB, 24 s for the whole folder.
14. **Rerun safety:** `_inbox/_done/` is never read again. An existing `content/projects/<slug>.md` is never overwritten: that folder is skipped and stays in the inbox. Originals are only moved, never changed or deleted. `scripts/importer.spec.ts` runs a real import in a temp folder twice to prove it.
15. **`magnetic.directive.spec.ts` "springs back" waits for its end state** (`vi.waitFor`, up to 2 s) instead of a fixed 600 ms sleep. It failed once in `check:fast` while the machine was busy: the spring-back is a rAF lerp, and jsdom ran fewer frames in 600 ms. It still asserts the same thing, that `translate` returns to `''`. Only the timing assumption changed.

## Task 2 — Analytics + conversion events (CONV-2, CONV-3)

16. **One allow-list for both sides:** `src/content/events.ts` (`EVENTS`, `isEventName`, `isEventPath`). The client's `EventName` type and the Pages Function read the same list, so they can't drift apart. The path must be same-site (`/…`, ≤ 200 characters). Anything else gets a 400.
17. **`pfTrack="<event>"`** is a two-line click directive on the CTA links (header, mobile menu and hero "Hire me", "I'm hiring", "Book a call", "Download resume"). Actions that already run code (copy email, form result, ⌘K commands, peek, walkthrough) call `AnalyticsService.track()` directly. `project_view` and `note_view` use an `effect` on the page's signal, so a prev/next swap inside the same route counts too.
18. **GPC also stops the Web Analytics beacon**, not only `track()`. It's cookie-free anyway, but a visitor who asks not to be tracked gets nothing loaded at all.
19. **The token is optional** (`providers.cloudflareAnalyticsToken`, validated as 32 hex characters). Pages' automatic Web Analytics needs no token, so `docs/ANALYTICS.md` says to use one or the other.
20. **No e2e spec this week** (cadence: Week 6 writes them). The unit tests cover the handler (204, 400, 405, 413, missing binding) and the client (production, dev, GPC, a throwing `sendBeacon`, `once()` per page view, the beacon's token and idle load, and the `pfTrack` click). The privacy text gained one sentence: `docs/week-6/REBASELINE-LIST.md`, `reviewed: false`.
21. **`serve-dist` answers `/api/event` like the function does without its binding** (POST → 204, anything else → 405). The smoke run caught it: every project page now sends `project_view` in production builds, and the static test server answered 404, which the console guard reports as an error. Lighthouse CI uses the same server, so Best Practices would have lost points for a console error that can't happen on Pages. The function's real logic is unit-tested in `functions/api/event.spec.ts`.

## Task 3 — Security headers, redirects, caching

22. **CSP:** the planned directives, exactly. `scripts/headers.spec.ts` parses `public/_headers` and checks each one, checks that the theme script's hash (from `src/index.html`) is allowed, and checks that the only external hosts are Turnstile and the two Web Analytics hosts. The event and contact endpoints are `'self'`. `media-src 'self'` is new. `providers.videoHost` in `owner.yml` adds that one origin in `dist/_headers` at build time (postbuild).
23. **No trailing slash, served as `<route>.html`.** Cloudflare Pages serves `privacy/index.html` at `/privacy/` and 308-redirects `/privacy` there, while every canonical URL, sitemap entry and internal link is `/privacy`. "Match the prerender output" would have meant one extra redirect on every visit and a canonical that disagrees with the final URL. So postbuild moves each `route/index.html` to `route.html`, which Pages serves at `/privacy`. It also writes a `/privacy/ /privacy 301` line per route into `dist/_redirects`. Nothing in the HTML changed. `serve-dist` already resolved `route.html`. `check-seo`, the sitemap and three file-reading e2e checks (`project.spec`, `work.spec`, `share.spec`) now read the flat paths through the new `pageFiles()`. Same assertions, new location. The fixtures build isn't postbuilt, so `notes.spec` keeps its paths. *Undo:* drop `flatten()` in postbuild and revert those paths.
24. **`style-src 'unsafe-inline'` stays.** Angular writes component `<style>` tags at runtime, the critical-CSS inliner writes a `<style>` block, and templates bind `style="--i: n"`. Without it the page renders unstyled. Scripts get no `unsafe-inline`.
25. **HSTS without `preload`** until the owner confirms the domain. It's in the launch checklist. **`interest-cohort=()` was removed** from `Permissions-Policy`: Chrome logs "Unrecognized feature" for it, which is a console error on every page. `X-Frame-Options: DENY` stays as the legacy twin of `frame-ancestors 'none'`.
26. **Caching:** Pages joins repeated headers with a comma, so `/*` carries no `Cache-Control`, and each path matches exactly one caching rule. The spec checks this for representative paths. The results:
    - hashed root bundles and `/fonts/*`: a year, `immutable`;
    - `/media/*` and `/og/*`: 30 days (`max-age=2592000`);
    - HTML (`/`, `/*.html`, `/work`, `/work/*`, `/notes`, `/notes/*`, which includes `rss.xml`, and `/privacy`): `max-age=0, must-revalidate`.
27. **`/resume` → the resume file named in `owner.yml` (302)** is written by postbuild, so renaming the file in `owner.yml` keeps the short link working. `/index.html → / 301` is static. `www` → apex is a Bulk Redirect (DNS level), documented in `DEPLOY.md`.
28. **`/.well-known/security.txt`** is written by postbuild (RFC 9116): `Contact: mailto:<owner.yml email>`, `Expires` one year after the build, `Preferred-Languages`, `Canonical`. Each build renews the expiry. With the placeholder email it's still written; `content:check` lists the email.

## Task 4 — Icons, manifest, launch SEO extras

29. **The icon set is generated from the monogram at `npm run content` time** (`scripts/icons.ts`) and is git-ignored, like the share images. The tracked placeholder `public/favicon.ico` left git (`git rm --cached`). It's now generated too, a one-image ICO around the 32 px PNG. So changing `monogram` in `owner.yml` updates every icon. The mark is the header's amber tile in Geist Mono 600, rendered with the share images' satori + resvg, which turns the letters into paths, so the SVG favicon needs no font.
30. **SVG favicon in light tabs:** the `prefers-color-scheme: light` query switches the tile to `--acc` (#9A5B00) with `--bg` letters. The amber tile is about 1.7:1 against a white tab strip, the same issue as week-3 #24. Dark tabs get the header's amber tile with `--on-amber` letters. `apple-touch-icon` (180) and the two maskable icons (192, 512) are full-bleed squares with the letters inside the inner 60 %.
31. **Manifest:** `display: browser`. There's no service worker or offline story, so the site shouldn't pretend to be an installable app. `theme_color` and `background_color` are `--bg` dark (the default theme). `short_name` is the name when it's ≤ 12 characters, otherwise the monogram. `<meta name="theme-color">` comes twice in `src/index.html`, with dark and light media queries (`--bg` of each theme). `serve-dist` now serves `.webmanifest` as `application/manifest+json`.
32. **Sitemap `lastmod`** is the latest commit date (`git log -1 --format=%cs`) of the files a route is built from (`routeSources()`): the project or note file, the projects or notes folder for the lists, and `owner.yml` + `profile.ts` for `/` and `/privacy`. If there's no history for those files (uncommitted, or CI's shallow checkout), it falls back to the build date. `robots.txt` already pointed to the absolute sitemap URL.
33. **Verification meta** (`owner.yml` `verification.google` → `google-site-verification`, `.bing` → `msvalidate.01`) is rendered by `SeoService` on every page, and only for the tokens that are set. Today none are set, so no tag ships.
34. **RSS autodiscovery was already conditional:** the `<link rel="alternate">` is added only by the `/notes` pages (week-4 #13), and those routes exist only when a note is published. No change.
35. **`postbuild` is idempotent:** `dist/_redirects` and `dist/_headers` are rebuilt from `public/` each run instead of appended to, so running postbuild twice no longer duplicates the slash redirects.

## Task 5 — Deploy and launch docs

36. **`docs/DEPLOY.md`** covers the Pages project (`npm run build`, output `dist/portfolio/browser`, `NODE_VERSION=24` from `.nvmrc`), preview deployments, the four secrets plus `CONTACT_FROM`, the `EVENTS` binding, Turnstile, the custom domain and HTTPS, `www` → apex as a Bulk Redirect, the WAF rule, a post-deploy check and rollback.
37. **One WAF rule for both endpoints** (30 POSTs per 10 minutes per IP). The free plan allows a single rate-limiting rule, and the plan asks for both `/api/contact` and `/api/event` to be covered. The contact-only rule in `CONTACT-SETUP.md` (5 per 10 minutes) became a pointer to it. The paid-plan alternative (two rules) is in the doc. *Undo:* restore the old CONTACT-SETUP §3.
38. **`docs/LAUNCH-CHECKLIST.md`** (first draft) links the generated `docs/PLACEHOLDERS.md` (Task 6) for the item-by-item content list instead of copying it, so it can't go stale. It has the accounts, search consoles, profile links, the HSTS preload decision and the Week 6 test gates.

## Task 6 — Strict placeholder check

39. **What counts, and where it goes.** "Blocks launch":
    - every `[bracket]` value in `owner.yml`, plus `example.com` and `github.com/[…]` style links;
    - Cloudflare's Turnstile **test** site key (it always passes, so it can't protect a live form);
    - required `owner.yml` fields left empty;
    - the resume file named in `owner.yml` missing from `public/`;
    - each `placeholder: true` project (one line per file, not one per bracket);
    - bracketed or fake values and the first bracketed body line in real projects and notes;
    - `reviewed: false` on a project or note;
    - bracketed board copy still in `src/content/profile.ts` (the privacy date and texts, the budget hint), by file line.

    "Nice to have": the optional `owner.yml` fields left empty (WhatsApp, analytics token, video host, verification tokens, testimonials, logos, budgets). Unpublished drafts are skipped, because they never ship.
40. **`docs/PLACEHOLDERS.md` has no timestamp**, so it only changes when the content does. Today: 51 block launch, 7 nice to have. `content:check` runs in `check:fast` (exit 0), after `content`. `--strict` is for Week 6 and launch.
41. **`content:check` is separate from `STRICT_CONTENT=1`** (week-3), which only fails the content build on placeholder projects. Both stay. The new check is the broader one, and the launch checklist links its output.
42. **CLAUDE.md §1 rule 2 and §4** now name `content/owner.yml` and the two new commands.

## Task 7 — Avatar likeness

43. **Done after the PR opened** (2026-12-10), see #45. A code-drawn likeness was tried first; the owner said it didn't look like him and sent his own cartoon instead.

## Task 8 — Handover

44. **The CI concurrency group now includes the event name** (`ci-<event>-<ref>`). With `cancel-in-progress` per branch, the push that carries this report would have cancelled the on-demand `full` run started just before it. Now pushes only cancel earlier push runs.

## After the PR opened

45. **The avatar is now the owner's own cartoon** (owner request, 2026-12-10), replacing the code-drawn board SVG (owner decision 2026-12-01). The owner then sent a second version without the sunglasses, which is the one used. I removed the image's gradient backdrop with a local script (flood fill from the edges, stopped by the figure's outline, largest shape kept) and put it on the board's amber halo; it ships as `public/img/avatar-480.webp` (21 KB) and `avatar-960.webp` (51 KB) with width/height set (no CLS), cropped about 1.3× tighter than the source so the face fills more of the card (owner request); the crop also drops the generator's corner mark. The original photo is not in the repo.
    - **Kept, as transforms on the image** (rule 4): the 6 s float (paused off-screen, off under reduced motion), the head turn toward the active section, the 404 tilt (−8°), and a 3 % lift while a "Hire me" CTA is hovered or focused, in place of the drawn smile (FR-43; the image already smiles).
    - **Gone with the drawing:** eyes following the cursor, blink, wave, and the light-mode sunglasses swap (FR-36 is superseded: the owner sent a version without glasses, used in both themes). `avatar.config.ts`, the eye maths and the unused `--av-*` colours are deleted; `lookSide` moved to `look.ts`.
    - **API:** one `label` (alt text) instead of `labelDark`/`labelLight`, since there is one image. `PROFILE.avatarLabel` and `notFound.avatar` are single strings now (CONTENT-REVIEW).
    - **Tests changed to the new design, none weakened:** the unit spec checks one sized image with alt text; the e2e hero, 404 and motion specs check the image, the halo per theme, the tilt and the lift instead of the removed drawn parts. The design-fidelity mask for the avatar card now covers all four Home boards. These browser specs run in Week 6.
    - Undo: revert the commit; the drawn avatar returns.
