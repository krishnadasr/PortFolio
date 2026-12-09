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
| `SITE.turnstileSiteKey` | Cloudflare test key `1x00000000000000000000AA` (always passes) | owner, Week 5 |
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

## Week 3 placeholders (from the boards, must fill before launch)

| Where | Placeholder |
|---|---|
| `content/projects/*.md` (6 files, `reviewed: false`) | `[Project name]`, `[Project 2]`…`[Project 6]`: title, `[YEAR]`, `[CLIENT]`, summary, role, timeline, stack, one-line result, case-study sections, key features. **No metrics**: proof badges, `LH [nn]` and results stay hidden until real numbers arrive (rule 6) |
| Project media | No posters, peek videos, walkthroughs, captions or screenshots. Frames show the board's empty browser chrome, and the gallery shows the board's caption cards. Each project needs `poster`, `peekWebm`/`peekMp4` (≤ 12 s), optionally `walkthrough` + `captions` (.vtt) and `gallery[]` with alt text |
| `links.live` / `links.source` | `https://example.com/` and `https://github.com/[you]`: replace with the real site and repo, or remove `source` to hide "Code ↗" |

## Week 3 copy written by Claude (`reviewed: false`)

| Where | Text |
|---|---|
| `/work` title / meta description | "Projects — {name}" / "Websites, web apps, landing pages and shops I have designed and built, with the results." |
| Filter group / view toggle accessible names | "Filter projects by type" / "Project view" |
| Empty filter state | "No projects of this type yet." (+ the "All" chip) |
| Filter live region | "{n} projects" |
| Play buttons accessible names | "Play walkthrough video", "Play preview: {project}" |
| Project page region names | "Results", "Case study", "More projects", "Screenshots" |
| Lightbox | "Screenshot viewer", "Close", "Previous screenshot", "Next screenshot", counter "{i} of {n}" |
| Project facts keys | "ROLE", "TIMELINE", "TYPE", "STACK" (board) — values are placeholders |
| Share images | label "WEB DEVELOPER"; subtitles: home "Fast, revenue-ready websites and web apps that earn.", /work "Websites, web apps, landing pages and shops.", /privacy "What this site collects, and why.", 404 "This page moved or never existed." |
| Notes (week 4) | "← NEWER", "OLDER →" (post page), region name "More notes"; `/notes` meta description "Notes on fast websites, SEO and building sites that sell."; RSS channel title "Notes — {name}"; share image label "NOTE", `/notes` subtitle "Writing on speed, SEO and sites that sell." (board h2) |
| Fixture notes | `tests/fixtures/content/notes/*.md`: board titles, placeholder summaries and bodies (`reviewed: false`, tests only, never shipped) |
| Contact (week 4) | errors: "Enter your name (2–80 characters).", "Choose what you’re looking for.", "Tell me a bit more: at least 20 characters.", "Keep it under 2000 characters.", "Keep the budget under 60 characters.", summary "Please fix: {fields}."; "Choose one" (mobile select); "Copied ✓" / "Email address copied"; honeypot label "Leave this empty"; no-JS line "The form needs JavaScript for its spam check. Email me directly:". Board/plan copy used verbatim: "Thanks — I’ll reply within [24] hours.", "Something went wrong. Email me directly:", "Sending…", "Enter a full email, like name@example.com" |
| Contact placeholders | `[24]` reply hours, `[Budget range]` (no ranges yet), `SITE.cityShort` `[City]`, `SITE.whatsappUrl` `https://wa.me/[number]`, `SITE.turnstileSiteKey` = Cloudflare test key |
| ⌘K menu (week 4) | board copy verbatim: "Type a command", "ESC", "ACTIONS", "GO TO", "Copy email", "Book a 15-min call", "Switch to light/dark theme", "↑↓ MOVE · ↵ OPEN", "LOADS ONLY WHEN OPENED · ~3 KB". Written: group titles "PROJECTS", "NOTES", "LINKS"; "Download resume", "All projects", "No results for “{q}”", "Email address copied"; keywords per command (`commands.ts`) |
| Console greeting (FR-44) | "Hi, fellow developer 👋" / "Built with Angular (zoneless, prerendered), SCSS and a little GSAP. No UI kit." / "The code is on GitHub:" / "Open to freelance projects and full-time roles. Say hello:" — `reviewed: false` |
| Privacy (FR-22, week 4) | board copy verbatim, filled from `SITE.services` (`[FORM SERVICE]`, `[PROVIDER]`) and `SITE.email`; "Last updated: [DATE]". Needs the owner's providers and a legal check; add Cloudflare Turnstile (spam check) to the form paragraph. `reviewed: false` |
| 404 (FR-23, week 4) | board copy verbatim; avatar alt text written: "Illustration of {name}, head tilted, looking puzzled" / "… in sunglasses, head tilted, looking puzzled". `reviewed: false` |
| Avatar likeness (week 4) | `src/app/avatar/avatar.config.ts`: board colours and shapes until the owner's reference photo arrives (skin, hair, brows, glasses, facial hair, shirt) |

## Week 5 (reviewed: false)

- `content/owner.yml`: the comments that explain each field.
- `content/HOW-TO-ADD-CONTENT.md`: the owner's how-to.
- Importer placeholders written into new project files: `[Describe screenshot N]` alt text, the case-study headings and the captions stub `[Captions to write before launch]`.
- Privacy → Analytics (`PROFILE.privacy`): the new sentence about anonymous event counts (CONV-3).
- Avatar alt text (`PROFILE.avatarLabel`, `notFound.avatar`): "Illustration of [Your Name] in a black cap, smiling" and the 404 variant (week-5 DECISIONS #45).
