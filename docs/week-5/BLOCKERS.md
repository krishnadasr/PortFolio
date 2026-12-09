# Week 5 — Blockers

None new this week. Every fast-check failure was fixed at its root (DECISIONS #15, #21).

Still open from Week 4, moved to Week 6 by the owner (not worked on this week):

1. Angular event replay can lose a click in the first ~10 ms after DOMContentLoaded (`docs/week-4/BLOCKERS.md` #1).
2. WebKit "Target crashed" under parallel load in one ⌘K test (`docs/week-4/BLOCKERS.md` #2).

**Not removed (needs the owner):** `content/projects/_inbox/_done/My Shop 2026!/` on this machine holds the synthetic clips from the importer trial (DECISIONS #13). It's git-ignored and the importer never reads `_done/`. The session's safety check blocked deleting the folder, so it's there for you to delete.
