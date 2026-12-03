// Notes pipeline (FR-47): content/notes/<slug>.md → validated, rendered, newest first.
// Build-time only: nothing here ships to the browser.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import matter from 'gray-matter';
import { Marked, type Token, type Tokens } from 'marked';
import { z } from 'zod';
import type { Note, NoteBodies } from '../src/content/types';
import { formatIssues } from './projects';

/** Words per minute for the reading time (plan: max(1, ceil(words / 220))). */
export const WPM = 220;

export function readingMinutes(words: number): number {
  return Math.max(1, Math.ceil(words / WPM));
}

/** Words of the Markdown body as read: code included, Markdown punctuation not counted. */
export function countWords(markdown: string): number {
  return markdown.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

// YAML turns 2026-11-28 into a Date; keep the calendar day as written (UTC).
const isoDate = z
  .union([z.date(), z.string()])
  .transform((d) => (d instanceof Date ? d.toISOString().slice(0, 10) : d))
  .pipe(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a date like 2026-11-28'));

const schema = z
  .object({
    title: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case'),
    date: isoDate,
    summary: z.string().min(1),
    tags: z.array(z.string().min(1)).default([]),
    published: z.boolean(),
    reviewed: z.boolean(),
  })
  .strict();

const marked = new Marked({ gfm: true });

/**
 * Fenced code → shiki HTML with both themes as CSS variables (`--shiki-light` / `--shiki-dark`), so
 * the page picks the right one per `data-theme` with no client JS.
 */
async function highlight(tokens: Token[]): Promise<void> {
  const code: Tokens.Code[] = [];
  marked.walkTokens(tokens, (t) => {
    if (t.type === 'code') code.push(t as Tokens.Code);
  });
  if (!code.length) return;
  const { codeToHtml } = await import('shiki');
  for (const t of code) {
    const html = await codeToHtml(t.text, {
      lang: t.lang || 'text',
      // The -default themes keep every token ≥ 4.5:1 on --s1 (the classic ones fail AA).
      themes: { light: 'github-light-default', dark: 'github-dark-default' },
      defaultColor: false,
    });
    Object.assign(t, { type: 'html', raw: html, text: html, block: true, pre: true });
  }
}

/** Parse + validate one note; the body is rendered to HTML. */
export async function parseNote(
  file: string,
  text: string,
): Promise<{ note?: Omit<Note, 'newer' | 'older'>; html?: string; errors: string[] }> {
  const { data, content } = matter(text);
  const fm = schema.safeParse(data);
  if (!fm.success) return { errors: formatIssues(file, fm.error) };
  const expected = basename(file, '.md');
  if (fm.data.slug !== expected)
    return { errors: [`${file}: slug must match the file name ("${expected}")`] };
  if (!content.trim()) return { errors: [`${file}: the body is empty`] };
  const tokens = marked.lexer(content);
  if (tokens.some((t) => t.type === 'heading' && (t as Tokens.Heading).depth === 1))
    return { errors: [`${file}: use "## " headings in the body (the page h1 is the title)`] };
  await highlight(tokens);
  return {
    note: { ...fm.data, readingMinutes: readingMinutes(countWords(content)) },
    html: marked.parser(tokens),
    errors: [],
  };
}

/** Newest first (ties by slug), with newer/older neighbours; duplicate slugs are errors. */
export function orderNotes(list: Omit<Note, 'newer' | 'older'>[]): {
  notes: Note[];
  errors: string[];
} {
  const sorted = [...list].sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
  const errors = sorted
    .filter((n, i) => sorted.findIndex((m) => m.slug === n.slug) !== i)
    .map((n) => `content/notes: duplicate slug "${n.slug}"`);
  const notes = sorted.map((n, i) => ({
    ...n,
    newer: sorted[i - 1]?.slug ?? null,
    older: sorted[i + 1]?.slug ?? null,
  }));
  return { notes, errors };
}

/** Reads, validates and orders every `<dir>/*.md`. Unpublished notes get no entry and no route. */
export async function loadNotes(
  dir: string,
): Promise<{ notes: Note[]; bodies: NoteBodies; errors: string[] }> {
  if (!existsSync(dir)) return { notes: [], bodies: {}, errors: [] };
  const errors: string[] = [];
  const parsed: Omit<Note, 'newer' | 'older'>[] = [];
  const bodies: NoteBodies = {};
  for (const f of readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()) {
    const r = await parseNote(`${dir}/${f}`, readFileSync(join(dir, f), 'utf8'));
    errors.push(...r.errors);
    if (r.note?.published && r.html !== undefined) {
      parsed.push(r.note);
      bodies[r.note.slug] = r.html;
    }
  }
  const ordered = orderNotes(parsed);
  return { notes: ordered.notes, bodies, errors: [...errors, ...ordered.errors] };
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** RSS 2.0 for /notes/rss.xml (summaries only; the post page has the full text). */
export function rss(origin: string, site: string, description: string, notes: Note[]): string {
  const items = notes
    .map(
      (n) => `    <item>
      <title>${esc(n.title)}</title>
      <link>${origin}/notes/${n.slug}</link>
      <guid isPermaLink="true">${origin}/notes/${n.slug}</guid>
      <pubDate>${new Date(`${n.date}T00:00:00Z`).toUTCString()}</pubDate>
      <description>${esc(n.summary)}</description>
    </item>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(`Notes — ${site}`)}</title>
    <link>${origin}/notes</link>
    <atom:link href="${origin}/notes/rss.xml" rel="self" type="application/rss+xml"/>
    <description>${esc(description)}</description>
    <language>en</language>
${items}
  </channel>
</rss>
`;
}
