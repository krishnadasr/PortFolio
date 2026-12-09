# How to add your content

Everything the site says about you comes from the files below. You never edit code.

## 1. Your details: `content/owner.yml`

Open `content/owner.yml` and replace every value in `[square brackets]`. Each field has a comment that says what it is and where it shows. Optional fields can be left empty (`''`) to hide what they feed.

## 2. Projects: drop a folder in `content/projects/_inbox/`

Make one folder per project, for example `content/projects/_inbox/My Shop/`, and put in it:

| File | What it is |
|---|---|
| `peek.mov` / `peek.mp4` | 6–10 s screen recording for the card preview. The import keeps the first 8 s, drops the sound and makes it about 1 MB. |
| `walkthrough.mp4` | 30–60 s walkthrough. It is converted to MP4 at up to 1080p, and its frame at 1 s becomes the poster. |
| `walkthrough.vtt` | Captions for the walkthrough (optional, but needed before launch). |
| `poster.png` | The card image (optional; otherwise the walkthrough frame or the first screenshot). |
| Any `.png` / `.jpg` | Screenshots, in name order. The first 3 make the gallery. |
| `project.yml` | Optional. The same fields as a project's front matter (`title`, `type`, `year`, `client`, `summary`, `result`, `role`, `timeline`, `stack`, `links`, `metrics`, …) and `body` for the case study. Anything you leave out becomes a `[placeholder]`. |

Only add real numbers to `metrics`. Without them, the proof badges and results stay hidden.

## 3. Resume: `public/resume.pdf`

Put your resume in `public/` with the file name set in `owner.yml` (`resume: resume.pdf`).

## 4. Notes (blog posts): `content/notes/<slug>.md`

One Markdown file per post, with `title`, `slug`, `date`, `summary`, `published: true` and `reviewed` in the front matter. Notes appear on the site only once at least one is published.

## 5. Build

```
npm run content:import && npm run build
```

- `content:import` turns each inbox folder into `content/projects/<slug>.md` plus its media in `public/media/<slug>/`. It moves the folder to `_inbox/_done/` and never deletes your originals. Run it again any time: finished folders and existing projects are skipped.
- `npm run build` checks `owner.yml` and every project, and names the field if something is wrong.
- `npm run content:check` lists every placeholder that is still left.

Imported projects are marked `reviewed: false` until you have read them.
