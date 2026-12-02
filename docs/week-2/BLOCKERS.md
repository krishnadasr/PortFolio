# Week 2 — Blockers

## 1. How I work, light theme: active step number colour (needs the owner)

- **What:** `tests/design/fidelity.spec.ts` › "How I work matches the board at step 2 of 5", `design-1440`, light only. Style parity: `"02" color: board rgb(245, 181, 68) vs build rgb(154, 91, 0)`. Pixel diff passes (0.49 %).
- **Evidence:** `docs/week-2/compare/Home.light.how-i-work.compare.png`. The light board hard-codes `#F5B544` for the active number (and the dark/light inactive numbers use the theme muted colour). `#F5B544` on the light background `#F7F6F3` is ≈ 1.7:1 for 14 px text; WCAG AA needs 4.5:1, and `--acc` exists in the light theme exactly for amber-as-text.
- **Tried:** (1) board colour → axe `color-contrast` fails (rule 5); (2) `--acc` → style parity fails (rule 1); (3) a scoped "decided style" exception in the fidelity test, logged like the Week 1 avatar mask → not applied: it reads as weakening a test (rule 8), so that call is yours.
- **What would unblock it:** owner picks one —
  a) keep `--acc` (accessible) and approve a documented style exception for this one element;
  b) use the board amber and accept a WCAG AA failure in light mode;
  c) update the light board to `--acc`, then re-run `npm run design:refs`.
- Related, not failing: How I work dim levels were raised for contrast (DECISIONS #13); same kind of choice.

`check:all` stops at `test:design` because of this one test; every later step (Lighthouse, bundle, SEO) was run separately and is reported.
