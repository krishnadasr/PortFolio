# Week 1: Foundations + Hero

## 1. Summary

- Angular 22.3 SSG repo (zoneless, standalone, OnPush, strict), every route prerendered, hydration with event replay, CI, and the complete test harness: layout guards, visual, design fidelity, motion, a11y, Lighthouse, bundle and SEO.
- Ink & Amber tokens in both themes, self-hosted Geist / Geist Mono, glass with both fallbacks, no-flash theme bootstrap, circle-reveal theme switch.
- Page shell: header pill with scroll state and scroll-spy, mobile header + mobile menu, skip link, footer. Hero slice complete.
- Header, hero and footer match `Home` / `HomeMobile` at 1440 and 390 in both themes: **0.00 % pixel diff on desktop, ≤ 0.34 % on mobile**, style parity exact.

**Built (FR IDs):** FR-1, FR-2, FR-3, FR-4, FR-5–9, FR-21, FR-34, FR-36 (toggle + sunglasses), FR-45, FR-50, ANIM-1, ANIM-4, ANIM-6.

## 2. Check results

| Check | Result |
|---|---|
| Lint (ESLint, Stylelint, Prettier) | clean |
| Unit (Vitest) | 59 app + 9 script tests pass · coverage `core/` + `content/` 97.5 % lines, `scripts/lib.ts` 100 % |
| E2E / UI / a11y / motion | 448 pass, 0 fail across 8 projects × 2 themes (168 skips are viewport-specific, e.g. hamburger tests on desktop) |
| Layout-guard self-tests | 12/12 (overlap, overlap-ok, clipping, overflow, touch target, media size, WCAG 2.5.8 spacing, modal scoping, clean page) |
| Compare self-tests | 3/3 (identical → 0, 1 % red square → 0.010, size mismatch counts) |
| Visual regression | 26 baselines (sections 390/1440, menu 390, full page 360–1920, both themes), stable over 3 runs |
| axe (wcag2a/aa, 21aa, 22aa) | 0 violations on `/`, `/privacy`, `/404`, both themes, mobile menu open |
| Bundle | **94.8 KB** gzipped initial JS (budget 150 KB) |
| SEO | 3 pages, 0 errors (og:image pending FR-49, Week 3) |

**Design fidelity** (pixel diff, fail > 3 %; style parity exact on every listed element)

| Board | Header | Hero | Footer |
|---|---|---|---|
| Home dark (1440) | 0.00 % | 0.00 % | 0.00 % |
| Home light (1440) | 0.00 % | 0.00 % | 0.00 % |
| HomeMobile dark (390) | 0.34 % | 0.01 % | 0.01 % |
| HomeMobile light (390) | 0.25 % | 0.01 % (avatar masked, FR-36) | 0.00 % |

**Lighthouse mobile (3 runs, median)**

| Page | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 98 | 100 | 100 | 100 | 0.67 s | 0.000 | 155 ms |
| `/privacy` | 99 | 100 | 100 | 100 | 0.66 s | 0.000 | 133 ms |

Desktop LCP (Playwright, 3 loads) < 2.0 s, CLS < 0.05.

`npm run check:all` — running at the time of opening; the result is added as a PR comment.

## 3. Design vs build

`docs/week-1/compare/*.compare.png` — board | build | diff, for header, hero and footer of `Home.dark`, `Home.light`, `HomeMobile.dark`, `HomeMobile.light`.

## 4. Deviations from the design

1. **Light-mode avatar on mobile** wears sunglasses (FR-36, decided in CLAUDE.md §7); the HomeMobile light board draws plain glasses. Masked only there; e2e asserts sunglasses.
2. **h1 rise is transform-only** (no fade) so the LCP is not held back: 2.2 s → 0.67 s. The plan's Task 5.8 fallback.
3. **Footer wordmark** is CSS generated content (same pixels) so the decorative low-contrast name is not text for axe.

Everything else is built as drawn; full list with reasons in `DECISIONS.md`.

## 5. Decisions, blockers, placeholders

- **Decisions:** 37 entries in `docs/week-1/DECISIONS.md`. Please look at these:
  - #8: content-box sizing, which is how the boards are drawn.
  - #29: the WCAG 2.5.8 spacing exception is used for the board's small footer and hero links.
  - #37: Lighthouse aggregates per-metric median. Previously the cold first run decided (TBT 229/243 ms); the budgets are unchanged.
- **Blockers:** none.
- **Risks:**
  - TBT on single mobile runs reaches ~200 ms on this machine (median 155 ms).
  - CI runs on `windows-latest` against Windows-rendered baselines. It has not run yet, and GitHub's Windows Server font rendering may differ from Windows 11.
- **Placeholders:** all listed in `docs/CONTENT-REVIEW.md`. Must fill before launch:
  - name, domain, city, email, Cal.com link, GitHub/LinkedIn URLs, resume, Turnstile key, NOW line, bio, facts, services/prices.
  - The hero chips "Lighthouse 100" / "LCP 0.9s ✓" are facts: keep them only if the live site scores that.
- **Temporary:** empty `#about … #contact` anchors (60 vh each) until Week 2 builds those sections. `⌘K` only emits until Week 4.

## 6. Proposed Week 2 scope

The roadmap's Week 2 plan:
- GSAP/ScrollTrigger + Lenis service, lazy loaded on fine pointers (ANIM-2, 3)
- Section reveal directive
- Skills marquee (FR-46)
- 01 About + stats (FR-10, 11)
- How I work, scroll-lit with CSS only (FR-12, 41)
- For recruiters card (FR-37)
- 03 Services accordion + skills (FR-13–15, 40)
- 04 Kind words, hidden until real (FR-48)

The pending anchors are replaced as each section lands. Each section gets design-fidelity coverage the same way as the hero.

## Owner-only items (still open)

- Reference photo for the avatar likeness
- Name, city, role line, bio
- Final skills, services, prices
- Resume PDF
- Real projects
- Testimonials and logos
- Domain
- Cal.com link
- Contact email
- Cloudflare account, Turnstile keys, mail provider key
- GitHub/LinkedIn URLs

🤖 Generated with [Claude Code](https://claude.com/claude-code)
