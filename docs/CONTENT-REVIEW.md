# Content review

Every placeholder and every piece of copy Claude wrote. Placeholders stay until the owner sends real content (rule 6).

## Placeholders (must fill before launch)

| Where | Placeholder | Source |
|---|---|---|
| `SITE.name` | `[Your Name]` (+ h1 lines `[Your` / `Name]`, monogram `YN`) | Home board |
| `SITE.domain` | `example.com` (canonical, OG, sitemap, robots) | owner, Week 5 |
| `SITE.city` | `[City, Kerala]` | Home board |
| `SITE.email` | `[you@email.com]` | Style guide console message |
| `SITE.calLink` | `https://cal.com/[you]` | owner |
| `SITE.githubUrl` / `linkedinUrl` | `https://github.com/[you]`, `https://www.linkedin.com/in/[you]` | owner |
| `SITE.resumeUrl` | `/resume.pdf` (file not present yet) | owner |
| `SITE.turnstileSiteKey` | `[TURNSTILE_SITE_KEY]` | owner, Week 5 |
| `PROFILE.now` | `[X]`, `[Y]`, `[Z]` | Home board footer |
| `PROFILE.facts` | `[Frontend / Angular role]`, `[Immediately / 30 days]`, `[City]` | Home board |
| `PROFILE.services` | `[Business websites]`, `[5–8 pages]`, `[2–4 weeks]`, `[₹ XX,XXX]`, other service names | Home board |
| `PROFILE.bio` | `[Bio paragraph 1 …]`, `[Bio paragraph 2 …]` | Home board |
| `PROFILE.chips` | "Lighthouse 100", "LCP 0.9s ✓" — **facts**: keep only if the live site really scores this | Home board |
| Privacy page | `Last updated: [DATE]`, body `[PLACEHOLDER]` | Week 4 |

## Copy written by Claude (`reviewed: false`)

| Where | Text |
|---|---|
| Home meta description | "Web developer building fast, revenue-ready websites and web apps that earn." (from the role line) |
| Privacy meta description | "What this site collects, why, and how to reach me about it." |
| 404 meta description | "This page doesn’t exist. Head back to the home page." |
| Skip link | "Skip to content" |
| Search button accessible name | "Search — open command menu" |
| Mobile menu dialog label | "Menu" |
| Person JSON-LD `jobTitle` | "Web developer" |

## Week 2 placeholders (from the boards, must fill before launch)

| Where | Placeholder |
|---|---|
| `PROFILE.about.stats` | `[X]` years, `[X]` sites shipped, `[9X]` average Lighthouse — **facts**: real numbers only |
| `PROFILE.about.bio` | two desktop paragraphs + one mobile paragraph |
| `PROFILE.facts` | `[Frontend / Angular role]`, `[Immediately / 30 days]`, `[City]` (+ mobile short forms) |
| `PROFILE.services` | names, outcomes, `[5–8 pages]`, `[2–4 weeks]`, `[₹ XX,XXX]` |
| `SITE.resumeUrl` | `/resume.pdf` — no file shipped; the link crawler fails once it exists (then drop the exemption) |
| `PROFILE.testimonials` / `logos` | empty → Kind words absent. Fixture copy lives in `tests/fixtures/content/testimonials.ts` only |

## Week 2 copy written by Claude (`reviewed: false`)

| Where | Text |
|---|---|
| Marquee list accessible name | "Skills" |
| Mobile How I work list accessible name | "How I work" |
| Copy email live-region message | "Email copied" |
| Copy email temporary label | "Copied ✓" (not on the board; required feedback, an addition) |
| Copy fallback | shows `SITE.email` as selectable text when copying fails |
| How I work fallback label | "5 STEPS" (from WEEK-2-PLAN) |
| Kind words mobile heading | visually hidden h2 "What clients say" (the mobile board shows only the label) |
