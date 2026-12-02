# Week 2 — Blockers

None open.

## Resolved

1. **How I work, light theme: active step number colour.** The board draws `#F5B544` (≈ 1.7:1 on `#F7F6F3`, fails WCAG AA); the build uses `--acc` (`#9A5B00`). Owner chose option a on PR #2: keep the accessible colour with a documented exception. `tests/design/fidelity.spec.ts` `APPROVED_STYLES` holds that one exact mismatch (reported as an annotation); every other style difference still fails. See DECISIONS #14.
