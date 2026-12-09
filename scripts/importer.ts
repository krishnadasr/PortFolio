// Pure planning for `npm run content:import` (week-5 Task 1): which inbox files become which media
// outputs, and the project Markdown. The I/O (ffmpeg, sharp, moving folders) is in
// scripts/import-projects.ts.
import { extname } from 'node:path';
import { stringify } from 'yaml';
import { IMAGE_WIDTHS, PROJECT_TYPES, SECTIONS } from './projects';

export const INBOX = 'content/projects/_inbox';
export const DONE = '_done';
export const PEEK_SECONDS = 8;
/** FR-24: aim for about 1 MB; the encoder raises the CRF step by step until it fits. */
export const PEEK_TARGET_BYTES = 1024 * 1024;
export const GALLERY_MAX = 3;

const VIDEO = new Set(['.mov', '.mp4', '.m4v', '.webm', '.mkv', '.avi']);
const IMAGE = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.tif', '.tiff']);

/** "My Shop 2026!" → "my-shop-2026". */
export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Seconds from ffmpeg's "Duration: 00:01:02.50" line; null when absent. */
export function durationOf(ffmpegStderr: string): number | null {
  const m = ffmpegStderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null;
}

export interface InboxFiles {
  peek?: string;
  walkthrough?: string;
  captions?: string;
  poster?: string;
  shots: string[];
  /** Files the importer doesn't know what to do with (reported, left in place). */
  ignored: string[];
}

/** Sort an inbox folder's file names into roles by name: peek.*, walkthrough.*, poster.*, images. */
export function classify(files: string[]): InboxFiles {
  const out: InboxFiles = { shots: [], ignored: [] };
  for (const f of [...files].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    const ext = extname(f).toLowerCase();
    const base = f.slice(0, f.length - ext.length).toLowerCase();
    if (f === 'project.yml' || f.startsWith('.')) continue;
    if (VIDEO.has(ext) && base === 'peek' && !out.peek) out.peek = f;
    else if (VIDEO.has(ext) && base === 'walkthrough' && !out.walkthrough) out.walkthrough = f;
    else if (ext === '.vtt' && !out.captions) out.captions = f;
    else if (IMAGE.has(ext) && base === 'poster' && !out.poster) out.poster = f;
    else if (IMAGE.has(ext)) out.shots.push(f);
    else out.ignored.push(f);
  }
  return out;
}

/** Every file the import writes for a project, relative to the project's media folder. */
export function plannedOutputs(files: InboxFiles): string[] {
  const img = (name: string) =>
    IMAGE_WIDTHS.flatMap((w) => [`${name}-${w}.avif`, `${name}-${w}.webp`]);
  const out: string[] = [];
  if (files.peek) out.push('peek.webm', 'peek.mp4');
  if (files.walkthrough) out.push('walkthrough.mp4', 'walkthrough.vtt');
  if (files.poster || files.walkthrough || files.shots.length) out.push(...img('poster'));
  files.shots.slice(0, GALLERY_MAX).forEach((_, i) => out.push(...img(`shot-${i + 1}`)));
  return out;
}

export interface MediaFacts {
  peekSeconds?: number;
  walkthroughSeconds?: number;
  poster?: { width: number; height: number };
  shots: { width: number; height: number }[];
}

type Yml = Record<string, unknown>;
const P = (s: string) => `[${s}]`;

/** project.yml (optional, front-matter fields) + what was encoded → the project's Markdown file. */
export function projectMarkdown(
  slug: string,
  folder: string,
  yml: Yml,
  files: InboxFiles,
  facts: MediaFacts,
  order: number,
): string {
  const m = `/media/${slug}`;
  const media: Yml = { gallery: [] };
  if (facts.poster) media['poster'] = { src: `${m}/poster`, alt: '', ...facts.poster };
  if (files.peek && facts.peekSeconds)
    media['peek'] = { webm: `${m}/peek.webm`, mp4: `${m}/peek.mp4`, seconds: facts.peekSeconds };
  if (files.walkthrough && facts.walkthroughSeconds)
    media['walkthrough'] = {
      src: `${m}/walkthrough.mp4`,
      captions: `${m}/walkthrough.vtt`,
      seconds: facts.walkthroughSeconds,
    };
  media['gallery'] = facts.shots.map((s, i) => ({
    src: `${m}/shot-${i + 1}`,
    alt: P(`Describe screenshot ${i + 1}`),
    ...s,
  }));
  const given = (yml['media'] ?? {}) as Yml;
  const fm: Yml = {
    title: yml['title'] ?? folder,
    slug,
    type: yml['type'] ?? PROJECT_TYPES[0],
    year: yml['year'] ?? P('YEAR'),
    client: yml['client'] ?? P('CLIENT'),
    summary: yml['summary'] ?? P('One sentence: what it is, who it’s for, and the result.'),
    ...(yml['pitch'] ? { pitch: yml['pitch'] } : {}),
    result: yml['result'] ?? P('One-line result'),
    role: yml['role'] ?? P('Your role'),
    timeline: yml['timeline'] ?? P('X weeks'),
    stack: yml['stack'] ?? [P('Stack')],
    ...(yml['stackShort'] ? { stackShort: yml['stackShort'] } : {}),
    featured: yml['featured'] ?? false,
    order: yml['order'] ?? order,
    links: yml['links'] ?? {},
    media: { ...media, ...given },
    metrics: yml['metrics'] ?? {},
    published: yml['published'] ?? true,
    reviewed: false,
  };
  // The schema only allows '[YEAR]' on placeholder projects; any bracket left keeps it one.
  fm['placeholder'] = strings({ ...fm, media: undefined }).some((s) => /\[[^\]]*\]/.test(s));
  const body =
    typeof yml['body'] === 'string'
      ? yml['body'].trim()
      : SECTIONS.map((s) =>
          s === 'Key features'
            ? `## ${s}\n\n- ${P('Feature 1')}\n- ${P('Feature 2')}\n- ${P('Feature 3')}`
            : `## ${s}\n\n### ${P('Headline')}\n\n${P('2–3 sentences in your own words.')}`,
        ).join('\n\n');
  return `---\n# Imported from ${INBOX}/${folder} by \`npm run content:import\`. reviewed: false until the owner checks it.\n${stringify(fm, { lineWidth: 0 })}---\n\n${body}\n`;
}

/** Placeholder captions so the walkthrough validates; `content:check` lists the bracket. */
export const CAPTIONS_STUB = `WEBVTT\n\n00:00:00.000 --> 00:00:05.000\n[Captions to write before launch]\n`;

/** Every string value inside a front-matter object. */
function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (v && typeof v === 'object') return Object.values(v).flatMap(strings);
  return [];
}
