# Week 2 — Decisions

Each entry: what, why, how to undo.

## Task 0

1. **Week 1 PR #1 was merged with no review comments.** Nothing to apply; `week-2` branched from an up-to-date `main`. Baseline `check:all` on `main` was green before any change. Week 1 had no blockers; its three design deviations (FR-36 sunglasses, transform-only h1 rise, CSS footer wordmark) were re-checked and still stand for the same reasons.

## Motion layer (Task 1)

2. **GSAP 3.15.1 + ScrollTrigger + CustomEase, Lenis 1.3.30** (approved runtime deps). `CustomEase` registers `--ease` as the GSAP ease `pf`, so JS and CSS motion share one curve. Chunks: GSAP core 27.3 KB, ScrollTrigger 17.8 KB, CustomEase 3.4 KB, Lenis 6.2 KB gzipped, all lazy (54.7 KB motion total, none in the initial bundle).
3. **Lenis runs with `autoRaf: false` on the GSAP ticker and `anchors: false`.** Anchors go through our own click handler so the offset and focus rules are identical with and without Lenis. Lenis stops whenever `html.is-locked` is set (the mobile menu and, later, the command menu), via a MutationObserver.
4. **Anchor offset = the header's *stuck* bottom (`top` + height) + 24 px**, and the target's layout position (`offsetTop` chain), not its transformed box: a pending reveal shifts it 24 px, and at the top of the page the header has not stuck yet. *Undo:* `scrollOffset()` / `layoutTop()` in `core/motion/anchors.ts`.
5. **WebKit stops some programmatic smooth scrolls part-way** (seen as landing 200–1300 px short under load). Native smooth scrolls are watched per frame and re-issued at most twice, unless the user wheels, touches or types. Unit-tested.
6. **Focus target for an anchor is the first visible `h2`/`h3`, else the section**, made focusable with `tabindex="-1"`. On mobile the recruiters card has no heading (board), so the card itself takes focus (`data-anchor="recruiters"`, because the desktop `#recruiters` section is hidden there).
7. **Reveal only hides elements whose top is below the viewport** when GSAP becomes ready (after idle), and `clearProps` leaves no inline style once done. Turning reduced motion on mid-session reverts tweens and clears every element still hidden.
8. **Sections are not `@defer`red.** CLAUDE.md §10 asks for `@defer (on viewport)` below the fold, but WEEK-2-PLAN requires every heading and paragraph visible with JS off and in the prerendered HTML (SEO). Deferred blocks prerender only their placeholder. Initial JS is 103.8 KB of 150 KB, so there is room. *Undo:* wrap sections in `@defer` with same-height placeholders when the budget needs it (Week 3–4 media will be the deciding factor).
9. **`data-motion="ready"` on `<html>`** signals the loaded motion layer to tests.

## Sections

10. **Marquee accessible name:** the first copy is a `<ul aria-label="Skills">`, the second `aria-hidden`. Kept accessible (not `aria-hidden` as a whole) because on 768–1023 px the strip is visible and the skill groups are far below. Hidden below 768 px: the HomeMobile board draws no marquee; the handoff note's section order lists it for mobile too, but the board is the approved drawing (rule 1).
11. **Marquee pause off-screen** reuses the hero's `is-offscreen` mechanism, extracted into `shared/offscreen/pauseOffscreen()`.
12. **Breakpoint stays 1024 px** (Week 1 #14). 768–1023 uses the mobile structures (About with steps + recruiters card, stacked services); looked at in screenshots at 768: no cramping, no bad wraps.
13. **How I work: dim levels raised for contrast (deviation).** The board's upcoming/passed opacities 0.4 / 0.75 put the muted 16 px step text at ≈ 2.2:1 (fails WCAG AA, rule 5; axe flagged it). Tokens `--hiw-upcoming` / `--hiw-passed`: dark 0.75 / 0.88, light 0.9 / 0.95, the lowest values that pass. Pixel diff vs board still 0.48 %, but in light the "lit" effect is now subtle. Image: `compare/Home.light.how-i-work.compare.png`. **Owner decision requested** (see report).
14. **How I work: active number colour in light uses `--acc` (#9A5B00), the board draws #F5B544.** #F5B544 on #F7F6F3 is ≈ 1.7:1 for 14 px text. **Owner approved (PR #2, option a):** kept, with one exact style-parity exception in `APPROVED_STYLES` (`tests/design/fidelity.spec.ts`), reported as an annotation. *Undo:* set the number to `var(--amber)` in light and delete the entry.
15. **How I work number colour switches via a registered custom property (`--hiw-n`) with step timing** on the scroll timeline (no fade). The motion test allows exactly this property in exactly the `hiw-num` scroll-driven animation; every other animation is still limited to transform / opacity / the board's pulse.
16. **How I work label text uses a passive, rAF-throttled scroll listener** (CSS cannot change text). Progressive enhancement: without it the label reads "5 STEPS". Fill width uses `scaleX` in `steps(5)` on the rows' view timeline (transform only).
17. **Services open/close animates `grid-template-rows` 0fr → 1fr** (300 ms) — the one non-transform/opacity transition, because content height is unknown (plan Task 6). None under reduced motion.
18. **Service numerals are generated content** (`::before { content: attr(data-n) }`, `aria-hidden`), like the Week 1 footer wordmark: closed rows draw them in `--line` (1.3:1), pure decoration that axe cannot classify. Each row's name is in its button.
19. **Mobile accordion header gets a 44 px touch target** with `margin: -3px; padding: 3px` (no layout change); the whole row is clickable through a `::after` overlay.
20. **Mobile service names are nudged 2.5 px down** (`position: relative`): the board baseline-aligns number and name and then centres the pair on the toggle; our number sits outside the button.
21. **Copy email feedback** ("Copied ✓" for 2 s + `aria-live` "Email copied", fallback shows the address) is an addition the board does not show, required by the plan.
22. **Resume link `/resume.pdf` is a known placeholder**: the crawler skips it *and asserts it still 404s*, so the exemption must be removed when the PDF ships.
23. **Kind words:** `src/content/testimonials.ts` is swapped by the `fixtures` Angular build configuration (`npm run build:fixtures`, served on :4301). The production `postbuild` fails on any `source: 'placeholder'` testimonial. The mobile heading is a visually hidden `h2` (the mobile board shows only the label).
24. **`check:all` now also runs `build:fixtures`.**

## Tests

25. **`settle()` ignores scroll-driven animations** (they follow scroll, never finish).
26. **`freeze(page, { clock: false })` for suites that run with the motion layer**: GSAP's ticker reads `Date.now`, which a frozen clock stalls. Layout guards and axe now scroll the page (`revealAll`) so every revealed element is checked at its end state.
27. **Layout guard refinements (self-tested both ways):** text inside a `data-clip-ok` region is checked by the region's box (the marquee's hidden overflow is not "outside the viewport"); runs inside one text block (same block ancestor) are not compared for overlap — tight display line-heights (About h2, 1.08) overlap by leading only. A span shifted onto another line still fails.
28. **Design fidelity for How I work** uses a 1440×1200 context with motion on and a clip screenshot (a full-page capture resizes the viewport and would move the scroll-driven state).
29. **Full-page regions** (header→Work, Recruiters→Services) are compared without the FR-36 avatar mask: HomeMobile light reads 2.02 % (warn, < 3 %) because of the sunglasses.
30. **Visual baselines re-shot**: full page at all widths (five new sections), new section baselines, and the mobile-390 footer crop (222 vs 223 px tall: content above now ends at a fractional y; the diff image shows no changed pixel). Before/after: `compare/visual-page-before-*.png` vs `tests/visual/__screenshots__/page-*`.
31. **Lazy-loading test identifies GSAP chunks by the "GSAP"/"GreenSock" banner** and checks Resource Timing start times against `loadEventEnd` (file names are hashed).
32. **CLS-while-scrolling runs in Chromium only** (Firefox/WebKit have no layout-shift entries).
33. **CI builds the fixtures site** (`npm run build:fixtures`) before e2e: the second Playwright web server (:4301) serves it. The first CI run on PR #2 failed without it.
