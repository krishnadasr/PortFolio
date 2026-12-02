// Projects content pipeline (FR-28): Markdown + front matter → validated, ordered, rendered JSON.
// Build-time only: nothing here ships to the browser.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import matter from 'gray-matter';
import { Marked, type Token, type Tokens } from 'marked';
import { z } from 'zod';
import type { Project, ProjectSection, Shot } from '../src/content/types';

export const PROJECT_TYPES = ['website', 'web-app', 'landing-page', 'e-commerce'] as const;
/** Every image ships at these widths as AVIF + WebP: `<src>-<w>.avif|webp`. */
export const IMAGE_WIDTHS = [800, 1600] as const;
/** FR-24: peeks are about 1 MB; the build warns above this. */
export const PEEK_WARN_BYTES = 1.5 * 1024 * 1024;
/** Case-study sections, in order (`## ` headings in the Markdown body). */
export const SECTIONS = ['The problem', 'What I built', 'My role', 'Key features'] as const;

const path = z.string().regex(/^\/media\/[\w./-]+$/, 'must be a /media/… path');
const shot = z.object({
  src: path,
  alt: z.string().min(1, 'alt text is required'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});
/** Posters sit inside a link that already names the project: decorative, empty alt allowed. */
const poster = shot.extend({ alt: z.string().default('') });
const url = z.string().url();

const schema = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case'),
    type: z.enum(PROJECT_TYPES),
    year: z.union([z.number().int().min(2000).max(2100), z.literal('[YEAR]')]),
    client: z.string().min(1),
    summary: z.string().min(1),
    pitch: z.string().min(1).optional(),
    result: z.string().min(1),
    role: z.string().min(1),
    timeline: z.string().min(1),
    stack: z.array(z.string().min(1)).min(1),
    stackShort: z.string().min(1).optional(),
    featured: z.boolean(),
    order: z.number().int(),
    links: z.object({ live: url.optional(), source: url.optional() }).default({}),
    media: z
      .object({
        poster: poster.optional(),
        peek: z.object({ webm: path, mp4: path, seconds: z.number().positive() }).optional(),
        walkthrough: z
          .object({ src: z.string().min(1), captions: path, seconds: z.number().positive() })
          .optional(),
        gallery: z.array(shot).max(3).default([]),
      })
      .default({ gallery: [] }),
    metrics: z
      .object({
        lighthouse: z.number().int().min(0).max(100).optional(),
        lcp: z
          .string()
          .regex(/^\d+(\.\d+)?s$/, 'like "0.9s"')
          .optional(),
        cls: z
          .string()
          .regex(/^\d+(\.\d+)?$/, 'like "0.01"')
          .optional(),
        a11y: z.number().int().min(0).max(100).optional(),
        proof: z.string().min(1).optional(),
        results: z
          .array(z.object({ value: z.string().min(1), label: z.string().min(1) }))
          .max(3)
          .optional(),
      })
      .default({}),
    placeholder: z.boolean(),
    published: z.boolean(),
    reviewed: z.boolean(),
  })
  .strict()
  .superRefine((p, ctx) => {
    if (p.year === '[YEAR]' && !p.placeholder)
      ctx.addIssue({ code: 'custom', path: ['year'], message: 'must be a year (YYYY)' });
  });

export type FrontMatter = z.infer<typeof schema>;

/** "content/projects/x.md: title is required" style messages, one per problem. */
export function formatIssues(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => {
    const field = i.path.join('.') || '(front matter)';
    if (i.code === 'invalid_type' && i.input === undefined) return `${file}: ${field} is required`;
    if (i.code === 'invalid_value' && 'values' in i)
      return `${file}: ${field} must be one of ${i.values.map((v) => `'${String(v)}'`).join(', ')}`;
    if (i.code === 'unrecognized_keys') return `${file}: unknown field ${i.keys.join(', ')}`;
    return `${file}: ${field} ${i.message}`;
  });
}

const marked = new Marked({ gfm: true });

/** Fenced code → shiki HTML (lazy import: only when a body has code). */
async function highlight(tokens: Token[]): Promise<void> {
  const code = tokens.filter((t): t is Tokens.Code => t.type === 'code');
  if (!code.length) return;
  const { codeToHtml } = await import('shiki');
  for (const t of code) {
    const html = await codeToHtml(t.text, { lang: t.lang || 'text', theme: 'github-dark' });
    Object.assign(t, { type: 'html', raw: html, text: html, block: true, pre: true });
  }
}

/**
 * Splits the body into the four case-study sections. Each of the first three holds a `### `
 * headline and 2–3 sentences; "Key features" holds a list.
 */
export async function parseBody(
  file: string,
  body: string,
): Promise<{ story: ProjectSection[]; features: string[]; errors: string[] }> {
  const errors: string[] = [];
  const tokens = marked.lexer(body);
  await highlight(tokens);
  const groups: { title: string; tokens: Token[] }[] = [];
  for (const t of tokens) {
    if (t.type === 'heading' && (t as Tokens.Heading).depth === 2)
      groups.push({ title: (t as Tokens.Heading).text.trim(), tokens: [] });
    else if (t.type !== 'space') groups.at(-1)?.tokens.push(t);
  }
  const titles = groups.map((g) => g.title);
  if (titles.join('|') !== SECTIONS.join('|'))
    errors.push(
      `${file}: body needs the sections ${SECTIONS.map((s) => `"## ${s}"`).join(', ')} in order (found ${titles.map((t) => `"${t}"`).join(', ') || 'none'})`,
    );
  const story: ProjectSection[] = [];
  const features: string[] = [];
  groups.forEach((g, i) => {
    if (g.title === 'Key features') {
      const list = g.tokens.find((t): t is Tokens.List => t.type === 'list');
      if (!list?.items.length) errors.push(`${file}: "Key features" needs a list`);
      for (const item of list?.items ?? []) features.push(marked.parseInline(item.text) as string);
      return;
    }
    const [head, ...rest] = g.tokens;
    if (head?.type !== 'heading' || (head as Tokens.Heading).depth !== 3 || !rest.length) {
      errors.push(`${file}: "${g.title}" needs a "### " headline and a paragraph`);
      return;
    }
    story.push({
      label: `${String(i + 1).padStart(2, '0')} — ${g.title.toUpperCase()}`,
      heading: marked.parseInline((head as Tokens.Heading).text) as string,
      html: marked.parser(rest) as string,
    });
  });
  return { story, features, errors };
}

/** Parse + validate one Markdown file. */
export async function parseProject(
  file: string,
  text: string,
): Promise<{ project?: Omit<Project, 'prev' | 'next'>; errors: string[] }> {
  const { data, content } = matter(text);
  const fm = schema.safeParse(data);
  if (!fm.success) return { errors: formatIssues(file, fm.error) };
  const errors: string[] = [];
  const expected = basename(file, '.md');
  if (fm.data.slug !== expected)
    errors.push(`${file}: slug must match the file name ("${expected}")`);
  const body = await parseBody(file, content);
  errors.push(...body.errors);
  if (errors.length) return { errors };
  const { story, features } = body;
  return { project: { ...fm.data, story, features }, errors };
}

/** Sort by `order`, link prev/next (wrapping), and check there is exactly one featured project. */
export function orderProjects(list: Omit<Project, 'prev' | 'next'>[]): {
  projects: Project[];
  errors: string[];
} {
  const errors: string[] = [];
  const sorted = [...list].sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  const featured = sorted.filter((p) => p.featured);
  if (sorted.length && featured.length !== 1)
    errors.push(
      `content/projects: exactly one project needs "featured: true" (found ${featured.length}${featured.length ? `: ${featured.map((p) => p.slug).join(', ')}` : ''})`,
    );
  const seen = new Set<string>();
  for (const p of sorted) {
    if (seen.has(p.slug)) errors.push(`content/projects: duplicate slug "${p.slug}"`);
    seen.add(p.slug);
  }
  const n = sorted.length;
  const projects = sorted.map((p, i) => ({
    ...p,
    prev: sorted[(i - 1 + n) % n]?.slug ?? p.slug,
    next: sorted[(i + 1) % n]?.slug ?? p.slug,
  }));
  return { projects, errors };
}

/** Every file a project references must exist under `mediaRoot` (which is served at /media). */
export function mediaFiles(p: Project): string[] {
  const m = p.media;
  const img = (s: Shot) =>
    IMAGE_WIDTHS.flatMap((w) => [`${s.src}-${w}.avif`, `${s.src}-${w}.webp`]);
  return [
    ...(m.poster ? img(m.poster) : []),
    ...(m.peek ? [m.peek.webm, m.peek.mp4] : []),
    ...(m.walkthrough ? [m.walkthrough.captions] : []),
    ...(m.walkthrough?.src.startsWith('/media/') ? [m.walkthrough.src] : []),
    ...m.gallery.flatMap(img),
  ];
}

/** Errors for missing media, warnings for peeks over 1.5 MB (FR-24) and placeholder projects. */
export function checkMedia(
  projects: Project[],
  mediaRoot: string,
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const disk = (p: string) => join(mediaRoot, p.replace(/^\/media\//, ''));
  for (const p of projects) {
    for (const f of mediaFiles(p))
      if (!existsSync(disk(f)))
        errors.push(`content/projects/${p.slug}.md: missing media file ${f}`);
    for (const f of p.media.peek ? [p.media.peek.webm, p.media.peek.mp4] : []) {
      if (!existsSync(disk(f))) continue;
      const mb = statSync(disk(f)).size / 1024 / 1024;
      if (mb * 1024 * 1024 > PEEK_WARN_BYTES)
        warnings.push(
          `content/projects/${p.slug}.md: peek ${f} is ${mb.toFixed(1)} MB (keep it near 1 MB, max 1.5 MB)`,
        );
    }
  }
  return { errors, warnings };
}

/** Rule 6: placeholder projects must be replaced before launch (warning now, error from Week 6). */
export function placeholderProjects(projects: Pick<Project, 'slug' | 'placeholder'>[]): string[] {
  return projects.filter((p) => p.placeholder).map((p) => p.slug);
}

/** Reads, validates and orders every `<dir>/*.md`. Unpublished projects are dropped. */
export async function loadProjects(
  dir: string,
  label = dir,
): Promise<{ projects: Project[]; errors: string[] }> {
  if (!existsSync(dir)) return { projects: [], errors: [] };
  const errors: string[] = [];
  const parsed: Omit<Project, 'prev' | 'next'>[] = [];
  for (const f of readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()) {
    const r = await parseProject(`${label}/${f}`, readFileSync(join(dir, f), 'utf8'));
    errors.push(...r.errors);
    if (r.project?.published) parsed.push(r.project);
  }
  const ordered = orderProjects(parsed);
  return { projects: ordered.projects, errors: [...errors, ...ordered.errors] };
}
