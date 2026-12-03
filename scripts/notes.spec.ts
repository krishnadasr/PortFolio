import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countWords, loadNotes, orderNotes, parseNote, readingMinutes, rss } from './notes';
import { noteCard, routeCards } from './share-images';

const note = (fm: Record<string, string>, body = 'Some words here.') =>
  `---\n${Object.entries({
    title: 'A note',
    slug: 'a-note',
    date: '2026-11-28',
    summary: 'Short summary.',
    published: 'true',
    reviewed: 'false',
    ...fm,
  })
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')}\n---\n${body}\n`;

const words = (n: number) => Array.from({ length: n }, () => 'word').join(' ');

describe('readingMinutes (max(1, ceil(words / 220)))', () => {
  it.each([
    [0, 1],
    [1, 1],
    [220, 1],
    [221, 2],
    [880, 4],
    [990, 5],
    [1100, 5],
  ])('%i words → %i min', (w, min) => expect(readingMinutes(w)).toBe(min));

  it('counts words, not Markdown punctuation', () => {
    expect(countWords('## Heading\n\n- one two\n- three\n\n---\n\n`code` x')).toBe(6);
  });
});

describe('parseNote', () => {
  it('accepts a valid note and computes reading time', async () => {
    const r = await parseNote('content/notes/a-note.md', note({}, words(1100)));
    expect(r.errors).toEqual([]);
    expect(r.note).toMatchObject({
      slug: 'a-note',
      date: '2026-11-28',
      readingMinutes: 5,
      tags: [],
    });
    expect(r.html).toContain('<p>');
  });

  it('names a missing field', async () => {
    const r = await parseNote('content/notes/a-note.md', note({ summary: '""' }));
    expect(r.note).toBeUndefined();
    expect(r.errors[0]).toContain('content/notes/a-note.md');
  });

  it('rejects a bad date, a slug that is not the file name, an empty body and an h1', async () => {
    const f = 'content/notes/a-note.md';
    expect((await parseNote(f, note({ date: 'Nov 28' }))).errors[0]).toMatch(/date/);
    expect((await parseNote(f, note({ slug: 'other' }))).errors[0]).toMatch(/file name/);
    expect((await parseNote(f, note({}, '   '))).errors[0]).toMatch(/empty/);
    expect((await parseNote(f, note({}, '# Title\n\ntext'))).errors[0]).toMatch(/## /);
  });

  it('highlights code at build time with both themes as CSS variables', async () => {
    const r = await parseNote('content/notes/a-note.md', note({}, '```ts\nconst a = 1;\n```'));
    expect(r.html).toContain('class="shiki');
    expect(r.html).toContain('--shiki-light');
    expect(r.html).toContain('--shiki-dark');
  });
});

describe('orderNotes', () => {
  const base = { summary: 's', tags: [], published: true, reviewed: false, readingMinutes: 1 };
  it('sorts newest first and links newer/older neighbours', () => {
    const { notes, errors } = orderNotes([
      { ...base, title: 'b', slug: 'b', date: '2026-10-01' },
      { ...base, title: 'a', slug: 'a', date: '2026-11-01' },
      { ...base, title: 'c', slug: 'c', date: '2026-09-01' },
    ]);
    expect(errors).toEqual([]);
    expect(notes.map((n) => [n.slug, n.newer, n.older])).toEqual([
      ['a', null, 'b'],
      ['b', 'a', 'c'],
      ['c', 'b', null],
    ]);
  });

  it('reports duplicate slugs', () => {
    const n = { ...base, title: 'x', slug: 'x', date: '2026-10-01' };
    expect(orderNotes([n, n]).errors).toEqual(['content/notes: duplicate slug "x"']);
  });
});

describe('loadNotes', () => {
  it('returns nothing for a missing folder (rule 6: no notes, no section)', async () => {
    expect(await loadNotes('does/not/exist')).toEqual({ notes: [], bodies: {}, errors: [] });
  });

  it('skips unpublished notes and loads the fixtures newest first', async () => {
    const { notes, bodies, errors } = await loadNotes('tests/fixtures/content/notes');
    expect(errors).toEqual([]);
    expect(notes.map((n) => n.slug)).toEqual([
      'fast-client-site',
      'angular-ssg-portfolio',
      'seo-basics',
    ]);
    expect(Object.keys(bodies)).not.toContain('unpublished-draft');
    expect(notes[0]?.readingMinutes).toBe(5);
  });

  it('collects errors from bad files', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'notes-'));
    writeFileSync(join(dir, 'a-note.md'), note({ slug: 'wrong' }));
    const r = await loadNotes(dir);
    expect(r.notes).toEqual([]);
    expect(r.errors).toHaveLength(1);
  });
});

describe('rss', () => {
  it('is RSS 2.0 with one escaped item per note', async () => {
    const { notes } = await loadNotes('tests/fixtures/content/notes');
    const xml = rss('https://example.test', 'A & B', 'desc <x>', notes);
    expect(xml).toMatch(/^<\?xml version="1.0"/);
    expect(xml.match(/<item>/g)).toHaveLength(3);
    expect(xml).toContain('<title>Notes — A &amp; B</title>');
    expect(xml).toContain('<description>desc &lt;x&gt;</description>');
    expect(xml).toContain('<link>https://example.test/notes/fast-client-site</link>');
    expect(xml).toContain('<pubDate>Sat, 28 Nov 2026 00:00:00 GMT</pubDate>');
  });
});

describe('note share cards', () => {
  it('adds /notes and one card per note only when notes exist', async () => {
    const { notes } = await loadNotes('tests/fixtures/content/notes');
    expect(Object.keys(routeCards([])).some((r) => r.startsWith('/notes'))).toBe(false);
    const cards = routeCards([], notes);
    expect(Object.keys(cards).filter((r) => r.startsWith('/notes'))).toEqual([
      '/notes',
      '/notes/fast-client-site',
      '/notes/angular-ssg-portfolio',
      '/notes/seo-basics',
    ]);
    const first = notes[0];
    if (first) expect(noteCard(first)).toMatchObject({ label: 'NOTE', title: first.title });
  });
});
