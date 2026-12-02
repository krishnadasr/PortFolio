import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Project } from '../src/content/types';
import {
  PROJECT_TYPES,
  checkMedia,
  loadProjects,
  mediaFiles,
  orderProjects,
  parseBody,
  parseProject,
  placeholderProjects,
} from './projects';

const FILE = 'content/projects/project-2.md';
const valid = readFileSync('content/projects/project-2.md', 'utf8');
const without = (field: string) => valid.replace(new RegExp(`^${field}:.*\\n`, 'm'), '');

describe('parseProject (validation)', () => {
  it('accepts a placeholder project file', async () => {
    const { project, errors } = await parseProject(FILE, valid);
    expect(errors).toEqual([]);
    expect(project?.title).toBe('[Project 2]');
    expect(project?.story.map((s) => s.label)).toEqual([
      '01 — THE PROBLEM',
      '02 — WHAT I BUILT',
      '03 — MY ROLE',
    ]);
    expect(project?.features).toEqual(['[Feature 1]', '[Feature 2]', '[Feature 3]']);
  });

  it('names the file and the missing field', async () => {
    const { project, errors } = await parseProject(FILE, without('title'));
    expect(project).toBeUndefined();
    expect(errors).toEqual(['content/projects/project-2.md: title is required']);
  });

  it('names the allowed values for an unknown type', async () => {
    const { errors } = await parseProject(FILE, valid.replace('type: website', "type: 'blog'"));
    expect(errors).toEqual([
      `content/projects/project-2.md: type must be one of ${PROJECT_TYPES.map((t) => `'${t}'`).join(', ')}`,
    ]);
  });

  it('rejects unknown fields, a slug that is not the file name and "[YEAR]" on a real project', async () => {
    expect(
      (await parseProject(FILE, valid.replace('order: 2', 'order: 2\ncolour: red'))).errors,
    ).toEqual(['content/projects/project-2.md: unknown field colour']);
    expect((await parseProject('content/projects/other.md', valid)).errors).toEqual([
      'content/projects/other.md: slug must match the file name ("other")',
    ]);
    expect(
      (await parseProject(FILE, valid.replace('placeholder: true', 'placeholder: false'))).errors,
    ).toEqual(['content/projects/project-2.md: year must be a year (YYYY)']);
  });

  it('requires alt text on gallery images', async () => {
    const text = valid.replace(
      'reviewed: false',
      'reviewed: false\nmedia:\n  gallery:\n    - { src: /media/p/desktop, alt: "", width: 1600, height: 1000 }',
    );
    expect((await parseProject(FILE, text)).errors).toEqual([
      'content/projects/project-2.md: media.gallery.0.alt alt text is required',
    ]);
  });
});

describe('parseBody', () => {
  it('needs the four sections in order', async () => {
    const { errors } = await parseBody(FILE, '## My role\n\n### x\n\ny\n');
    expect(errors[0]).toMatch(
      /needs the sections "## The problem", "## What I built", "## My role", "## Key features"/,
    );
  });

  it('needs a headline and a paragraph per story section, and a features list', async () => {
    const body =
      '## The problem\n\nno headline\n\n## What I built\n\n### h\n\np\n\n## My role\n\n### h\n\np\n\n## Key features\n\nnot a list\n';
    expect((await parseBody(FILE, body)).errors).toEqual([
      `${FILE}: "The problem" needs a "### " headline and a paragraph`,
      `${FILE}: "Key features" needs a list`,
    ]);
  });

  it('renders inline Markdown and highlights code at build time', async () => {
    const body =
      '## The problem\n\n### A *slow* site\n\nIt took `9 s`.\n\n```ts\nconst a = 1;\n```\n\n## What I built\n\n### h\n\np\n\n## My role\n\n### h\n\np\n\n## Key features\n\n- **Fast**\n';
    const { story, features, errors } = await parseBody(FILE, body);
    expect(errors).toEqual([]);
    expect(story[0]?.heading).toBe('A <em>slow</em> site');
    expect(story[0]?.html).toContain('<code>9 s</code>');
    expect(story[0]?.html).toContain('class="shiki');
    expect(features).toEqual(['<strong>Fast</strong>']);
  });
});

type Raw = Omit<Project, 'prev' | 'next'>;
const raw = (slug: string, order: number, featured = false) =>
  ({ slug, order, featured, placeholder: false, media: { gallery: [] } }) as unknown as Raw;

describe('orderProjects', () => {
  it('sorts by order and wraps prev/next', () => {
    const list = [6, 3, 1, 5, 2, 4].map((o) => raw(`p${o}`, o, o === 1));
    const { projects, errors } = orderProjects(list);
    expect(errors).toEqual([]);
    expect(projects.map((p) => p.slug)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
    const by = (s: string) => projects.find((p) => p.slug === s);
    expect(by('p1')?.prev).toBe('p6');
    expect(by('p6')?.next).toBe('p1');
    expect(by('p4')?.prev).toBe('p3');
    expect(by('p4')?.next).toBe('p5');
  });

  it('fails without exactly one featured project, and on duplicate slugs', () => {
    expect(orderProjects([raw('a', 1), raw('b', 2)]).errors).toEqual([
      'content/projects: exactly one project needs "featured: true" (found 0)',
    ]);
    expect(orderProjects([raw('a', 1, true), raw('a', 2, true)]).errors).toEqual([
      'content/projects: exactly one project needs "featured: true" (found 2: a, a)',
      'content/projects: duplicate slug "a"',
    ]);
  });
});

describe('media checks', () => {
  const project = {
    slug: 'big',
    media: {
      poster: { src: '/media/big/poster', alt: '', width: 1600, height: 1000 },
      peek: { webm: '/media/big/peek.webm', mp4: '/media/big/peek.mp4', seconds: 8 },
      gallery: [],
    },
  } as unknown as Project;

  it('lists every referenced file', () => {
    expect(mediaFiles(project)).toEqual([
      '/media/big/poster-800.avif',
      '/media/big/poster-800.webp',
      '/media/big/poster-1600.avif',
      '/media/big/poster-1600.webp',
      '/media/big/peek.webm',
      '/media/big/peek.mp4',
    ]);
  });

  it('errors on missing files and warns on a 1.6 MB peek, naming the file', () => {
    const root = mkdtempSync(join(tmpdir(), 'media-'));
    mkdirSync(join(root, 'big'));
    writeFileSync(join(root, 'big', 'peek.webm'), Buffer.alloc(1.6 * 1024 * 1024));
    writeFileSync(join(root, 'big', 'peek.mp4'), Buffer.alloc(900 * 1024));
    const { errors, warnings } = checkMedia([project], root);
    expect(errors).toHaveLength(4);
    expect(errors[0]).toBe(
      'content/projects/big.md: missing media file /media/big/poster-800.avif',
    );
    expect(warnings).toEqual([
      'content/projects/big.md: peek /media/big/peek.webm is 1.6 MB (keep it near 1 MB, max 1.5 MB)',
    ]);
  });
});

describe('loadProjects', () => {
  it('loads the production placeholders: six, ordered, one featured, all placeholders', async () => {
    const { projects, errors } = await loadProjects('content/projects');
    expect(errors).toEqual([]);
    expect(projects.map((p) => p.title)).toEqual([
      '[Project name]',
      '[Project 2]',
      '[Project 3]',
      '[Project 4]',
      '[Project 5]',
      '[Project 6]',
    ]);
    expect(placeholderProjects(projects)).toHaveLength(6);
    // Rule 6: placeholders carry no media and no metrics.
    for (const p of projects) {
      expect(p.metrics).toEqual({});
      expect(p.media).toEqual({ gallery: [] });
    }
  });

  it('loads the fixtures with their media present', async () => {
    const { projects, errors } = await loadProjects('tests/fixtures/content/projects');
    expect(errors).toEqual([]);
    expect(checkMedia(projects, 'tests/fixtures/content/media')).toEqual({
      errors: [],
      warnings: [],
    });
    expect(placeholderProjects(projects)).toEqual([]);
  });

  it('drops unpublished projects and returns nothing for a missing folder', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'projects-'));
    writeFileSync(join(dir, 'project-2.md'), valid.replace('published: true', 'published: false'));
    expect(await loadProjects(dir)).toEqual({ projects: [], errors: [] });
    expect(await loadProjects(join(dir, 'nope'))).toEqual({ projects: [], errors: [] });
  });
});
