import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  classify,
  durationOf,
  plannedOutputs,
  projectMarkdown,
  slugify,
  type MediaFacts,
} from './importer';
import { importInbox } from './import-projects';
import { parseProject } from './projects';

const DROP = ['peek.mov', 'walkthrough.mp4', 'screen-1.png', 'screen-2.png', 'screen-3.png'];
const FACTS: MediaFacts = {
  peekSeconds: 8,
  walkthroughSeconds: 42.5,
  poster: { width: 1600, height: 900 },
  shots: [1, 2, 3].map(() => ({ width: 1600, height: 1000 })),
};

describe('importer plan', () => {
  it('peek + walkthrough + 3 PNGs, no project.yml → every planned output', () => {
    const files = classify(DROP);
    expect(files).toMatchObject({ peek: 'peek.mov', walkthrough: 'walkthrough.mp4' });
    expect(files.shots).toEqual(['screen-1.png', 'screen-2.png', 'screen-3.png']);
    const out = plannedOutputs(files);
    expect(out.filter((f) => f.startsWith('peek'))).toEqual(['peek.webm', 'peek.mp4']);
    expect(out).toContain('walkthrough.mp4');
    expect(out).toContain('poster-1600.avif'); // the walkthrough's poster frame
    // 3 screenshots × (AVIF + WebP) × IMAGE_WIDTHS (800/1600, the app's srcset contract).
    expect(out.filter((f) => f.startsWith('shot-'))).toHaveLength(3 * 2 * 2);
    expect(out).toHaveLength(2 + 2 + 4 + 12);
  });

  it('the new Markdown validates, with placeholders, reviewed: false and no metrics', async () => {
    const md = projectMarkdown('my-shop-2026', 'My Shop 2026!', {}, classify(DROP), FACTS, 7);
    const { project, errors } = await parseProject('content/projects/my-shop-2026.md', md);
    expect(errors).toEqual([]);
    expect(project).toMatchObject({
      title: 'My Shop 2026!',
      year: '[YEAR]',
      placeholder: true, // brackets left → still a placeholder project (the schema requires it)
      reviewed: false,
      published: true,
      order: 7,
      metrics: {},
    });
    expect(project?.media.peek).toEqual({
      webm: '/media/my-shop-2026/peek.webm',
      mp4: '/media/my-shop-2026/peek.mp4',
      seconds: 8,
    });
    expect(project?.media.gallery.map((s) => s.src)).toEqual(
      [1, 2, 3].map((i) => `/media/my-shop-2026/shot-${i}`),
    );
  });

  it('a complete project.yml makes a real project (placeholder: false)', async () => {
    const yml = {
      title: 'My Shop',
      type: 'e-commerce',
      year: 2026,
      client: 'Acme',
      summary: 'A shop.',
      result: 'More sales.',
      role: 'Everything',
      timeline: '3 weeks',
      stack: ['Angular'],
      metrics: { lighthouse: 98 },
      body: '## The problem\n\n### A\n\nB.\n\n## What I built\n\n### A\n\nB.\n\n## My role\n\n### A\n\nB.\n\n## Key features\n\n- One',
    };
    const files = classify(['shot.png']);
    const md = projectMarkdown(
      'my-shop',
      'My Shop',
      yml,
      files,
      { shots: [{ width: 1600, height: 1000 }] },
      3,
    );
    const { project, errors } = await parseProject('content/projects/my-shop.md', md);
    expect(errors).toEqual([]);
    expect(project).toMatchObject({
      placeholder: false,
      reviewed: false,
      metrics: { lighthouse: 98 },
    });
  });

  it('names: folder → slug', () => {
    expect(slugify('My Shop 2026!')).toBe('my-shop-2026');
    expect(slugify('  Café — Déjà Vu ')).toBe('cafe-deja-vu');
    expect(slugify('!!!')).toBe('');
  });

  it('classify: roles by file name, unknown files ignored', () => {
    expect(
      classify(['poster.jpg', 'captions.vtt', 'notes.txt', '.DS_Store', 'project.yml']),
    ).toEqual({
      poster: 'poster.jpg',
      captions: 'captions.vtt',
      shots: [],
      ignored: ['notes.txt'],
    });
    expect(classify(['shot-10.png', 'shot-2.png']).shots).toEqual(['shot-2.png', 'shot-10.png']);
  });

  it('durationOf reads ffmpeg output', () => {
    expect(durationOf('  Duration: 00:01:02.50, start: 0')).toBe(62.5);
    expect(durationOf('no duration')).toBeNull();
  });
});

describe('importer safety', () => {
  const cwd = process.cwd();
  let root = '';
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'pf-import-spec-'));
    process.chdir(root);
    mkdirSync('content/projects/_inbox/Tiny Site', { recursive: true });
  });
  afterEach(() => process.chdir(cwd));

  it('imports once, moves the folder to _done, then skips it; originals untouched', async () => {
    const png = await sharp({
      create: { width: 400, height: 250, channels: 3, background: '#F5B544' },
    })
      .png()
      .toBuffer();
    writeFileSync('content/projects/_inbox/Tiny Site/home.png', png);

    expect(await importInbox()).toEqual({ imported: 1, skipped: 0 });
    expect(existsSync('content/projects/tiny-site.md')).toBe(true);
    expect(readdirSync('public/media/tiny-site')).toContain('shot-1-800.webp');
    const original = 'content/projects/_inbox/_done/Tiny Site/home.png';
    expect(readFileSync(original).equals(png)).toBe(true);
    const md = readFileSync('content/projects/tiny-site.md', 'utf8');

    // Second run: _done is never re-imported, and an existing project is never overwritten.
    expect(await importInbox()).toEqual({ imported: 0, skipped: 0 });
    mkdirSync('content/projects/_inbox/Tiny Site');
    writeFileSync('content/projects/_inbox/Tiny Site/home.png', png);
    expect(await importInbox()).toEqual({ imported: 0, skipped: 1 });
    expect(readFileSync('content/projects/tiny-site.md', 'utf8')).toBe(md);
    expect(readFileSync(original).equals(png)).toBe(true);
  });
});
