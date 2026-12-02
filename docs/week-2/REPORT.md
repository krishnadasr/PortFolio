# Week 2: Intro sections + motion layer

Branched from `main` (Week 1 PR #1 merged, no review comments).

## 1. Summary

- Motion layer: GSAP + ScrollTrigger (+ Lenis on fine pointers) load after `load` + idle, never during SSR or under reduced motion. Section reveals; anchor links land below the header and focus the heading.
- Built from `Home` / `HomeMobile`: skills marquee, 01 About + stats, How I work (CSS scroll-driven), For recruiters (resume + Copy email), 03 Services accordion + skill groups, 04 Kind words (built, absent until real testimonials).
- Every new section matches the boards within **0.00–1.88 %** pixel diff at 1440 and 390 in both themes.
- **One open item: `check:all` is red on one style-parity check** — the light-theme How I work step number. The board's amber fails WCAG AA as text, so it's an owner decision (§5, BLOCKERS #1). Every other check is green.

**Built (FR IDs):** FR-10, FR-11, FR-12, FR-13, FR-14, FR-15, FR-37, FR-40, FR-41, FR-46, FR-48, ANIM-2, ANIM-3 (and the magnetic CTA on `gsap.quickTo`, ANIM-4).

## 2. Check results

| Check | Result |
|---|---|
| Lint (ESLint, Stylelint, Prettier) | clean |
| Unit (Vitest) | 100 app + 10 script tests · coverage `core/` + `content/` 97.97 % lines, `scripts/` 100 % |
| Build | 3 routes prerendered, CSP hash ok, placeholder-testimonial guard ok; `build:fixtures` ok |
| E2E / UI / a11y / motion | **767 passed, 0 failed** (305 skips are project-specific, e.g. touch-only tests on desktop) |
| Visual regression | 22 passed (stable over 2 repeat runs); baselines updated, see §4 |
| Design fidelity | **18 passed, 1 failed** (Home light · How I work "02" colour, BLOCKERS #1) |
| axe (wcag2a/aa, 21aa, 22aa) | 0 violations on every page and project, both themes, mobile menu open, Kind words rendered (fixtures) |
| Bundle | **103.8 KB** gzipped initial JS (budget 150). Motion chunks, all lazy: GSAP 27.3 + ScrollTrigger 17.8 + CustomEase 3.4 + Lenis 6.2 = **54.7 KB** |
| SEO | 3 pages, 0 errors (og:image pending FR-49, Week 3) |

`check:all` stops at `test:design` because of the one failure, so Lighthouse, bundle and SEO were run separately with the same commands.

**Design fidelity** (pixel diff; fail > 3 %, style parity exact)

| Board | About | How I work (step 2/5) | Recruiters | Services (row 01 open) | Kind words (fixtures) |
|---|---|---|---|---|---|
| Home dark (1440) | 0.00 % | 0.48 % | 0.17 % | 0.06 % | 0.06 % |
| Home light (1440) | 0.00 % | 0.49 % ✗ colour | 0.17 % | 0.05 % | 0.07 % |
| HomeMobile dark (390) | 0.00 % | in About | in About | 1.88 % | 0.68 % |
| HomeMobile light (390) | 0.00 % | in About | in About | 0.80 % | 0.71 % |

Full page (Task 9.2): header→Work 0.17 % (desktop), 0.22 % / 2.02 % (mobile dark / light; light includes the FR-36 sunglasses, unmasked here); Recruiters→end of Services 0.07 %. Header, hero and footer are unchanged from Week 1 (0.00 % desktop, ≤ 0.34 % mobile).

**Lighthouse mobile (3 runs, median)**

| Page | Perf | A11y | BP | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` | 97 | 100 | 100 | 100 | 0.79 s | 0.000 | 188 ms |
| `/privacy` | 97 | 100 | 100 | 100 | 0.63 s | 0.000 | 200 ms |

All assertions pass. **TBT is at the budget edge** (Week 1: 155 / 133 ms). The motion chunks load after idle, so they don't count here; the extra main-thread work is the hydration of five more sections. See risks.

## 3. Design vs build

`docs/week-2/compare/`, board | build | diff:
- per section: `{Home,HomeMobile}.{dark,light}.{about,how-i-work,recruiters,services,kind-words}.compare.png`
- full-page regions: `*.page-top.compare.png`, `*.page-recruiters-services.compare.png`

I looked at every one, plus the full-page screenshots at 360, 390, 768, 1280, 1440 and 1920 in both themes. 768–1023 uses the mobile structures with the marquee visible: no cramping and no bad wraps.

## 4. Deviations from the design

1. **How I work, light theme:** the active step number uses `--acc` (`#9A5B00`). The board draws `#F5B544`, which is 1.7:1 on the light background. This is the one failing check. → owner decision.
2. **How I work dim levels:** the board uses 0.4 / 0.75, which put the step text at ≈ 2.2:1. They're raised to the lowest values that pass AA: dark 0.75 / 0.88, light 0.9 / 0.95. Pixel diff still passes (0.48 %), but in light the "lights up" effect is now subtle. → owner decision. Image: `compare/Home.light.how-i-work.compare.png`.
3. **Additions (not on the board, required by the plan):** "Copied ✓" + "Email copied" announcement; the email shown as text if copying fails; the "5 STEPS" fallback label.

Visual baselines changed on purpose: full page at every width (five new sections) and new section baselines. The mobile-390 footer crop is 1 px shorter only because content above ends at a fractional y; the diff shows no changed pixel (`compare/visual-footer-390-crop-diff.png`). Before images: `compare/visual-page-before-*.png`.

## 5. Decisions, blockers, placeholders

- **Decisions:** 32 entries in `docs/week-2/DECISIONS.md`. Please look at:
  - #8: sections are not `@defer`red, so content is in the prerendered HTML and visible with JS off.
  - #13 / #14: the two How I work contrast choices.
  - #26 / #27: test-harness changes, each self-tested.
- **Blockers (`BLOCKERS.md`):** #1, How I work light number colour. Options:
  - a) keep the accessible colour and approve a documented exception;
  - b) use the board amber and accept an AA failure;
  - c) update the light board.
- **Risks:**
  - TBT at 188–200 ms (median) on this machine.
  - CI on `windows-latest` still unverified against these local baselines (Week 1 risk carried over).
- **Placeholders** (all in `docs/CONTENT-REVIEW.md`), must fill before launch:
  - stats `[X]` / `[9X]` (facts: real numbers only), bio, recruiter facts, services/timelines/prices
  - resume PDF: `/resume.pdf` is not shipped; the link test fails once it exists, as a reminder to drop the exemption
  - testimonials and logos: Kind words stays absent until then
- **Copy I wrote** (`reviewed: false` in CONTENT-REVIEW): the marquee and How I work list names, the Copy email feedback, the mobile Kind words heading.

## 6. Proposed Week 3 scope

ROADMAP Week 3, Work:
- project content pipeline (Markdown → JSON, prerendered project routes)
- 02 Selected work with Grid/List views, the list hover preview and card hover video
- project page from `ProjectPage.dc.html`
- share images (FR-49, which clears the SEO pending items)

Lighthouse on a project page. Watch TBT: a project route should get `@defer` for media-heavy blocks.

## Owner-only items (still open)

- Decide BLOCKERS #1 and DECISIONS #13 (How I work contrast)
- Reference photo for the avatar likeness
- Name, city, role line, bio, stats
- Final skills, services, prices
- Resume PDF
- Real projects
- Testimonials and logos
- Domain
- Cal.com link
- Contact email
- Cloudflare account, Turnstile keys, mail provider key
- GitHub/LinkedIn URLs
- Copy the Week 2 `.claude/settings.json` from the pack into place (adds the `week-2` push rules)

🤖 Generated with [Claude Code](https://claude.com/claude-code)
