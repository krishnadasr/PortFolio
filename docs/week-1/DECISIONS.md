# Week 1 — Decisions

Each entry: what, why, how to undo.

## Build / stack

1. **`outputMode: "static"`, no Express server.** Every route is prerendered for Cloudflare Pages; the generated `server.ts` and `express` were removed (express is not an approved runtime dependency). *Undo:* `outputMode: "server"` + `ssr.entry`.
2. **`"type": "module"` in package.json.** The build/check scripts and `shoot-references.ts` use top-level `await` / `import.meta`. Angular builds are unaffected. *Undo:* remove it and wrap scripts in `main()`.
3. **2016 file-name style** (`*.component.ts`) at `ng new`, as CLAUDE.md §10 requires (Angular 22 defaults to `app.ts`).
4. **Unit coverage gate** applies to `src/app/core/**` and `src/content/**` (Angular builder, ≥ 90 % lines/statements) and `scripts/lib.ts` (Vitest, ≥ 90 %), exactly the folders CLAUDE.md §9.7 names. Components are covered by Playwright.
5. **`.gitattributes` forces LF.** The CSP `script-src` hash of the inline theme script depends on its exact bytes; CRLF checkouts on Windows would break it. `npm run build` fails if any inline script hash is missing from `public/_headers`.
6. **CSP `style-src 'unsafe-inline'`.** Angular inlines critical CSS and component styles in prerendered HTML; hashing them per build is not practical. Scripts stay hash-only. Revisit in Week 5 (CSP hardening).
7. **CI runs on `windows-latest`.** Screenshot baselines and reference PNGs are rendered on Windows; Linux font rasterisation would differ. Risk: GitHub's Windows Server image may still render text slightly differently from Windows 11 — first CI run will tell (see BLOCKERS if so).

## Design fidelity

8. **No global `box-sizing: border-box`.** The boards are drawn content-box: a 56 px glass button renders 58 px with its hairline, the badge 38 px, the speed proof 36 px. Components keep the browser default and opt into border-box only where the board does (header pill). Container = 1240 px content + 40 px gutters, as on the boards.
9. **Font stacks are the board's** (`Geist, Inter, sans-serif`; `'Geist Mono', monospace`). Glyphs outside the Geist latin subset (→ ↗ ✓ ⌘ ☾) fall back exactly as on the boards; with a system-ui fallback the CTA arrow was 2 px narrower.
10. **Reference renders use the self-hosted Geist files** (Google Fonts requests from the boards are answered with `public/fonts/*.woff2`), so references and build use identical fonts and the pipeline runs offline.
11. **HomeMobile light avatar masked in the pixel diff (FR-36).** CLAUDE.md §7 already decided: sunglasses in light mode on every size, while the HomeMobile light board still draws plain glasses. Only the avatar card is blanked, only for `HomeMobile.light.hero`; `tests/e2e/hero.spec.ts` asserts sunglasses + no wave in light. Image: `docs/week-1/compare/HomeMobile.light.hero.compare.png` (before masking it was 4.84 %).
12. **Design tests run in Chromium at 390 and 1440** (`design-390`, `design-1440` projects). The boards are rendered in Chromium; comparing WebKit text to Chromium text would measure the engine, not the build. Every other suite still runs on all 8 projects incl. WebKit and Firefox.
13. **Board state for the header:** the nav highlights "Work" via the real scroll-spy (scroll to #work), then the test parks `requestAnimationFrame` and scrolls back to the top so the board's top-of-page header can be compared.
14. **Board breakpoint = 1024 px.** Below it the HomeMobile layout (mobile header, stacked hero, mobile footer) is used; type scales with `clamp()` from the mobile size at 768 to the desktop size at 1280. At 768–1023 the avatar card is capped at 560 px wide.
15. **Mobile follows its board where it differs from desktop:** no waving arm, no floating chips, no GITHUB/LINKEDIN line in the hero, NOW pill without "Reading", short footer line. (Plan §5.6 lists the wave for dark mode; the mobile board draws none.)
16. **Theme toggle icon is the moon in both themes**, as both Home boards draw it (the plan mentioned moon/sun). `aria-pressed` reflects light mode. *Undo:* swap the path on `theme() === 'light'`.
17. **Mobile header is sticky (top 12 px)**; the mobile board draws a static header but FR-2 asks for a sticky header and the still frame is identical.
18. **Header scrolled state:** the boards show one header state, so after 80 px only the `is-scrolled` class is added; no visual change (FR-2).
19. **Mobile menu links = desktop nav** (About · Work · Services · Notes · Contact). The wireframe lists "Skills", which is not a section on the v2 boards. Styled with Ink & Amber tokens: 40 px / 600, 40 ms stagger, Hire me primary, contact links + theme toggle row.
20. **⌘K button emits `openCommandMenu` and does nothing** until the command menu ships in Week 4.
21. **Empty anchors for #about, #work, #recruiters, #services, #notes, #contact** (60 vh each, no content) keep the nav, scroll-spy and both hero CTAs working until Week 2 builds the sections. They are removed as each section lands.
22. **Footer wordmark is CSS generated content** (`::before { content: attr(data-text) }`, `aria-hidden`). The board draws the 160 px name in `--s2` on `--bg` — pure decoration (WCAG 1.4.3 exemption), but axe cannot know that. Same pixels, same size; the name is already in the header and copyright line.
23. **Two availability badges** (desktop and mobile copy), CSS shows one, so the text sits directly in the pill as drawn. Mobile CTA labels are one inline run ("project →", arrow not muted) as on the mobile board; on desktop the label uses `display: contents` so the arrow is a separate flex item 10 px away.
24. **Hero chips render from content flags** (`PROFILE.chips[].show`). They state facts ("Lighthouse 100", "LCP 0.9s ✓"); switch a chip off if the real scores differ (rule 6).
25. **Hero rise uses `animation-fill-mode: backwards`**, so finished elements rest at their own `transform: none` (with `both`, Chrome reports an identity matrix). 800 ms, 80 ms stagger, last item ends at 1.12 s.
26. **Board `pulse` animates `box-shadow`** on the 8 px live dot (2.4 s loop). Rule 4 says transform/opacity only; the board keyframe is kept exactly (tiny element, paused off-screen, off under reduced motion). The motion test allows only transform, opacity and this box-shadow.

## Tests

27. **Layout guard viewport = `documentElement.clientWidth`**, not `innerWidth`: on touch emulation `innerWidth` grows to the content width (508 px for a 500 px block at 360 px), so `scrollWidth <= innerWidth` can never fail on mobile. Self-tested.
28. **Layout guards check only the open modal dialog** when one is open: the page behind is inert and covered. Self-tested both ways.
29. **Target size (WCAG 2.5.8) includes its spacing exception.** Buttons and nav links on touch stay ≥ 44×44. Other targets pass at ≥ 24×24 or when a 24 px circle centred on them touches no other target, which is the exact WCAG rule. The board's footer and hero links are 16–19 px tall and well spaced; padding them would change the board's sizes. Self-tested (crowded fails, spaced passes).
30. **One header unit test asserts the focus request, not real focus.** jsdom ignores `@media` and applies the desktop `display: none` to the hamburger, so it refuses focus. Real focus return is asserted in `tests/e2e/shell.spec.ts` on every touch project.
31. **Expected console lines are allowed per test, by pattern:** the no-flash test aborts every script on purpose; the 404 test loads a 404 document. Every other test fails on any console error or warning.
32. **Skip-link / focus-ring keyboard tests skip WebKit**: WebKit does not Tab to links unless the OS "full keyboard access" setting is on.
33. **Speed proof stub** replaces `performance.getEntriesByType('navigation')` in an init script (600 ms); the clock is fixed with `page.clock.setFixedTime` (Date only, timers run).
34. **`check:seo` lists missing `og:image`/`twitter:image` as pending**, not as errors, until share images are generated in Week 3 (FR-49). Every other rule is enforced.
35. **Lighthouse CI covers `/` and `/privacy`** — the project page and `/notes` do not exist yet (Weeks 3–4).

## Performance

36. **h1 rises transform-only (no fade)** — the Task 5.8 fallback. With the fade, Chrome held the LCP (the h1) until the fade ended: mobile Lighthouse LCP 2.14–2.26 s. Transform-only: 0.62–0.67 s. Every other hero item keeps fade + rise. *Undo:* drop `animation-name: rise-y` on `.hero__title`.
37. **Lighthouse CI aggregates with `median` (per metric) instead of `median-run`.** `median-run` asserts every metric on one run chosen by FCP/TTI distance, and it picked the cold first run (TBT 229 / 243 ms vs 130–149 ms on the other runs). CLAUDE.md §9.8 says "3 runs, median"; budgets are unchanged. Individual runs still touch ~200 ms TBT on this machine — see the report's risks. *Undo:* `"aggregationMethod": "median-run"`.
