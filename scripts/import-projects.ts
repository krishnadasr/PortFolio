// `npm run content:import`: each content/projects/_inbox/<folder>/ becomes content/projects/<slug>.md
// plus its media in public/media/<slug>/ (week-5 Task 1). The plan (which files, which outputs, the
// Markdown) is pure and unit-tested in scripts/importer.ts; this file runs ffmpeg and sharp.
// Never deletes anything: a processed folder moves to _inbox/_done/; an existing project is skipped.
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
  copyFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import sharp from 'sharp';
import { parse } from 'yaml';
import {
  CAPTIONS_STUB,
  DONE,
  GALLERY_MAX,
  INBOX,
  PEEK_SECONDS,
  PEEK_TARGET_BYTES,
  classify,
  durationOf,
  plannedOutputs,
  projectMarkdown,
  slugify,
  type MediaFacts,
} from './importer';
import { IMAGE_WIDTHS, PEEK_WARN_BYTES } from './projects';

const ffmpeg = ffmpegPath as unknown as string;
const run = (args: string[]) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args]);
const seconds = (file: string) =>
  durationOf(spawnSync(ffmpeg, ['-hide_banner', '-i', file], { encoding: 'utf8' }).stderr ?? '');
const size = (f: string) => statSync(f).size;
const round1 = (n: number) => Math.round(n * 10) / 10;

/** AVIF + WebP at every IMAGE_WIDTHS width (never enlarged); returns the largest output's size. */
async function images(src: string, out: string): Promise<{ width: number; height: number }> {
  let largest = { width: 0, height: 0 };
  for (const w of IMAGE_WIDTHS) {
    const img = sharp(src).resize({ width: w, withoutEnlargement: true });
    await img.clone().avif({ quality: 55 }).toFile(`${out}-${w}.avif`);
    const info = await img.clone().webp({ quality: 78 }).toFile(`${out}-${w}.webp`);
    largest = { width: info.width, height: info.height };
  }
  return largest;
}

/** First 8 s, no audio, WebM (VP9) + MP4 (H.264): raise the CRF until each is about 1 MB. */
function peek(src: string, dir: string): number {
  const scale = ['-vf', "scale='min(1280,iw)':-2", '-an', '-t', String(PEEK_SECONDS)];
  const encoders = [
    {
      file: 'peek.webm',
      crf: [34, 38, 42, 46, 50],
      args: [
        '-c:v',
        'libvpx-vp9',
        '-b:v',
        '0',
        '-row-mt',
        '1',
        '-deadline',
        'good',
        '-cpu-used',
        '4',
      ],
    },
    {
      file: 'peek.mp4',
      crf: [28, 31, 34, 37, 40],
      args: [
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
      ],
    },
  ];
  for (const e of encoders) {
    const out = join(dir, e.file);
    for (const crf of e.crf) {
      run(['-i', src, ...scale, ...e.args, '-crf', String(crf), out]);
      if (size(out) <= PEEK_TARGET_BYTES) break;
    }
    if (size(out) > PEEK_WARN_BYTES)
      console.warn(
        `⚠ ${out} is ${(size(out) / 1048576).toFixed(2)} MB (> 1.5 MB) at the highest CRF`,
      );
  }
  return round1(Math.min(PEEK_SECONDS, seconds(join(dir, 'peek.mp4')) ?? PEEK_SECONDS));
}

/** H.264 MP4 at ≤ 1080p (audio kept) + a poster frame at 1 s. */
function walkthrough(src: string, dir: string, frame: string): number {
  const vf =
    "scale=w='min(1920,iw)':h='min(1080,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2";
  const out = join(dir, 'walkthrough.mp4');
  run([
    '-i',
    src,
    '-vf',
    vf,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '23',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-movflags',
    '+faststart',
    out,
  ]);
  run(['-ss', '1', '-i', out, '-frames:v', '1', frame]);
  return round1(seconds(out) ?? 1);
}

function nextOrder(): number {
  const orders = readdirSync('content/projects')
    .filter((f) => f.endsWith('.md'))
    .map((f) =>
      Number(readFileSync(join('content/projects', f), 'utf8').match(/^order:\s*(\d+)/m)?.[1] ?? 0),
    );
  return Math.max(0, ...orders) + 1;
}

async function importFolder(folder: string): Promise<'done' | 'skipped'> {
  const src = join(INBOX, folder);
  const ymlPath = join(src, 'project.yml');
  const yml = existsSync(ymlPath)
    ? ((parse(readFileSync(ymlPath, 'utf8')) ?? {}) as Record<string, unknown>)
    : {};
  const slug = typeof yml['slug'] === 'string' ? yml['slug'] : slugify(folder);
  const md = join('content/projects', `${slug}.md`);
  if (!slug || existsSync(md)) {
    console.warn(
      `⚠ ${src}: ${slug ? `${md} already exists` : 'no usable name'}, skipped (nothing changed)`,
    );
    return 'skipped';
  }
  const files = classify(readdirSync(src));
  for (const f of files.ignored)
    console.warn(`⚠ ${src}/${f}: not a peek, walkthrough, poster, captions or image; left alone`);
  if (files.shots.length > GALLERY_MAX)
    console.warn(
      `⚠ ${src}: ${files.shots.length} screenshots, the gallery shows the first ${GALLERY_MAX}`,
    );
  console.log(`import ${folder} → ${slug}: ${plannedOutputs(files).length} media files`);

  const dir = join('public/media', slug);
  mkdirSync(dir, { recursive: true });
  const tmp = mkdtempSync(join(tmpdir(), 'pf-import-'));
  const facts: MediaFacts = { shots: [] };
  try {
    if (files.peek) facts.peekSeconds = peek(join(src, files.peek), dir);
    const frame = join(tmp, 'frame.png');
    if (files.walkthrough) {
      facts.walkthroughSeconds = walkthrough(join(src, files.walkthrough), dir, frame);
      const vtt = join(dir, 'walkthrough.vtt');
      if (files.captions) copyFileSync(join(src, files.captions), vtt);
      else writeFileSync(vtt, CAPTIONS_STUB);
    }
    const posterSrc = files.poster
      ? join(src, files.poster)
      : files.walkthrough
        ? frame
        : files.shots[0]
          ? join(src, files.shots[0])
          : null;
    if (posterSrc) facts.poster = await images(posterSrc, join(dir, 'poster'));
    for (const [i, s] of files.shots.slice(0, GALLERY_MAX).entries())
      facts.shots.push(await images(join(src, s), join(dir, `shot-${i + 1}`)));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  writeFileSync(md, projectMarkdown(slug, folder, yml, files, facts, nextOrder()));

  const done = join(INBOX, DONE);
  mkdirSync(done, { recursive: true });
  const target = join(done, folder);
  if (existsSync(target)) console.warn(`⚠ ${target} exists; ${src} stays in the inbox`);
  else renameSync(src, target);
  console.log(`✓ ${md} (reviewed: false) · media in ${dir}/`);
  return 'done';
}

/** Imports every inbox folder (paths relative to the working directory). Returns the count. */
export async function importInbox(): Promise<{ imported: number; skipped: number }> {
  if (!existsSync(INBOX)) {
    console.log(`content:import: no ${INBOX}/ folder, nothing to import`);
    return { imported: 0, skipped: 0 };
  }
  const folders = readdirSync(INBOX).filter(
    (f) => f !== DONE && !f.startsWith('.') && statSync(join(INBOX, f)).isDirectory(),
  );
  let imported = 0;
  for (const f of folders) if ((await importFolder(f)) === 'done') imported++;
  console.log(`content:import: ${imported} imported, ${folders.length - imported} skipped`);
  return { imported, skipped: folders.length - imported };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await importInbox();
