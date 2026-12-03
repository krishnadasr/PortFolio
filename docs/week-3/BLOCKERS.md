# Week 3 — Blockers

1. **Local Lighthouse TBT over 200 ms (all four pages).**
   - **Evidence:** `npm run lhci` medians on `/` 322 ms, `/work` 244 ms, a project page 287 ms, `/privacy` 228 ms. A same-machine A/B against `main` gave `/` 412 vs 420 ms and `/privacy` 161 vs 170 ms (DECISIONS #27): `main` is equally over budget today.
   - **Tried:** reran it three times, freed the ports, made sure no test runs were going on at the same time, and ran the A/B against `main`.
   - **Would unblock it:** a quiet machine, or CI's runner. If CI's Lighthouse also fails, Week 4 starts with a TBT investigation (hydration cost of the home sections and Work).
