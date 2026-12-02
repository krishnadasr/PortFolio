// Generates the test-only media in tests/fixtures/content/media (committed; re-run after changing it):
// posters and gallery shots (AVIF + WebP at 800/1600 px), a 2-second peek clip (WebM + MP4), a
// walkthrough clip and its captions. Usage: npx tsx scripts/fixture-media.ts
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ffmpeg from 'ffmpeg-static';

const ROOT = 'tests/fixtures/content/media';
const bin = ffmpeg as unknown as string;
const run = (args: string[]) => execFileSync(bin, ['-y', '-loglevel', 'error', ...args]);

/** A test pattern frame, hue-shifted per project so the shots differ. */
function still(out: string, w: number, h: number, hue: number, t = 0): void {
  const src = `testsrc2=size=${w}x${h}:rate=1:duration=${t + 1}`;
  const vf = `hue=h=${hue}`;
  run([
    '-f',
    'lavfi',
    '-i',
    src,
    '-ss',
    String(t),
    '-frames:v',
    '1',
    '-vf',
    vf,
    '-c:v',
    'libwebp',
    '-quality',
    '70',
    `${out}.webp`,
  ]);
  run([
    '-f',
    'lavfi',
    '-i',
    src,
    '-ss',
    String(t),
    '-frames:v',
    '1',
    '-vf',
    `${vf},format=yuv420p`,
    '-c:v',
    'libaom-av1',
    '-still-picture',
    '1',
    '-crf',
    '40',
    '-cpu-used',
    '8',
    `${out}.avif`,
  ]);
}

function shot(base: string, ratio: number, hue: number, t = 0): void {
  for (const w of [800, 1600]) still(`${base}-${w}`, w, Math.round(w * ratio), hue, t);
}

function clip(base: string, seconds: number, hue: number): void {
  const src = `testsrc2=size=640x400:rate=24:duration=${seconds}`;
  run([
    '-f',
    'lavfi',
    '-i',
    src,
    '-vf',
    `hue=h=${hue}`,
    '-an',
    '-c:v',
    'libvpx-vp9',
    '-b:v',
    '300k',
    `${base}.webm`,
  ]);
  run([
    '-f',
    'lavfi',
    '-i',
    src,
    '-vf',
    `hue=h=${hue},format=yuv420p`,
    '-an',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '30',
    '-movflags',
    '+faststart',
    `${base}.mp4`,
  ]);
}

const projects: {
  slug: string;
  hue: number;
  poster: boolean;
  peek: boolean;
  gallery?: boolean;
  walkthrough?: boolean;
}[] = [
  { slug: 'project-name', hue: 0, poster: true, peek: true, gallery: true, walkthrough: true },
  { slug: 'project-2', hue: 60, poster: true, peek: true },
  { slug: 'project-3', hue: 120, poster: false, peek: false },
  { slug: 'project-4', hue: 180, poster: true, peek: true },
  { slug: 'project-5', hue: 240, poster: true, peek: true },
  { slug: 'project-6', hue: 300, poster: true, peek: true },
];

for (const p of projects) {
  const dir = join(ROOT, p.slug);
  mkdirSync(dir, { recursive: true });
  if (p.poster) shot(join(dir, 'poster'), 10 / 16, p.hue);
  if (p.peek) clip(join(dir, 'peek'), 2, p.hue);
  if (p.gallery) {
    shot(join(dir, 'desktop'), 10 / 16, p.hue + 20, 0);
    shot(join(dir, 'mobile'), 844 / 390, p.hue + 40, 0);
    shot(join(dir, 'detail'), 10 / 16, p.hue + 60, 0);
  }
  if (p.walkthrough) {
    clip(join(dir, 'walkthrough'), 2, p.hue + 90);
    writeFileSync(
      join(dir, 'walkthrough.vtt'),
      'WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nTest caption one.\n\n00:00:01.000 --> 00:00:02.000\nTest caption two.\n',
    );
  }
  console.log(`fixture media: ${p.slug}`);
}
