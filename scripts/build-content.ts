// Content → src/generated/*.json (CLAUDE.md §8). Projects: content/projects/*.md (production) and
// tests/fixtures/content/projects/*.md (the `fixtures` build swaps projects.json for
// projects.fixtures.json). Notes (FR-47) the same way from content/notes and
// tests/fixtures/content/notes. Any validation error fails the build; warnings are printed.
// Share images (FR-49) for every route → public/og/; the notes RSS feed → public/notes/rss.xml.
// First of all, content/owner.yml → src/generated/owner.ts (scripts/owner.ts): the profile, the
// site config and everything that imports them load only after it is written.
// Fixture-only files (RSS, note share images) → tests/fixtures/.generated/, an asset of the
// `fixtures` build only.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { OWNER_FILE, writeOwner } from './owner';

const ownerErrors = writeOwner();
for (const e of ownerErrors) console.error(`✗ ${e}`);
if (ownerErrors.length) process.exit(1);
console.log(`content: ${OWNER_FILE} → src/generated/owner.ts`);

const { PROFILE } = await import('../src/content/profile');
const { SITE } = await import('../src/content/site.config');
const { loadNotes, rss } = await import('./notes');
const { checkMedia, loadProjects, placeholderProjects } = await import('./projects');
const { writeShareImages } = await import('./share-images');
const { writeIcons } = await import('./icons');

const sets = [
  {
    name: 'production',
    projects: 'content/projects',
    notes: 'content/notes',
    media: 'public/media',
    suffix: '',
    out: 'public',
  },
  {
    name: 'fixtures',
    projects: 'tests/fixtures/content/projects',
    notes: 'tests/fixtures/content/notes',
    media: 'tests/fixtures/content/media',
    suffix: '.fixtures',
    out: 'tests/fixtures/.generated',
  },
];

const write = (file: string, text: string) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

mkdirSync('src/generated', { recursive: true });
rmSync('tests/fixtures/.generated', { recursive: true, force: true });
const errors: string[] = [];
for (const set of sets) {
  const { projects, errors: e } = await loadProjects(set.projects);
  const media = checkMedia(projects, set.media);
  errors.push(...e, ...media.errors);
  for (const w of media.warnings) console.warn(`⚠ ${w}`);
  write(`src/generated/projects${set.suffix}.json`, `${JSON.stringify(projects, null, 2)}\n`);

  const notes = await loadNotes(set.notes);
  errors.push(...notes.errors);
  write(`src/generated/notes${set.suffix}.json`, `${JSON.stringify(notes.notes, null, 2)}\n`);
  write(`src/generated/note-bodies${set.suffix}.json`, `${JSON.stringify(notes.bodies)}\n`);
  // Rule 6: no notes → no feed (and no stale one from an earlier build).
  const feed = join(set.out, 'notes', 'rss.xml');
  rmSync(feed, { force: true });
  if (notes.notes.length)
    write(
      feed,
      rss(`https://${SITE.domain}`, SITE.name, PROFILE.notes.pageDescription, notes.notes),
    );
  console.log(
    `content (${set.name}): ${projects.length} projects, ${notes.notes.length} notes${notes.notes.length ? ' + RSS' : ''}`,
  );

  if (set.name === 'production') {
    const icons = await writeIcons('public', SITE.name, PROFILE.monogram);
    console.log(`content: ${icons.length} icon files + manifest → public/`);
    rmSync('public/og/notes', { recursive: true, force: true });
    rmSync('public/og/notes.png', { force: true });
    console.log(
      `content: ${await writeShareImages(projects, 'public', notes.notes)} share images → public/og/`,
    );
    // Rule 6: placeholders are a warning until launch week; STRICT_CONTENT=1 (Week 6) makes it an error.
    const ph = placeholderProjects(projects);
    const msg = `placeholder projects (replace before launch): ${ph.join(', ')}`;
    if (ph.length && process.env['STRICT_CONTENT'] === '1') errors.push(msg);
    else if (ph.length) console.warn(`⚠ ${msg}`);
  } else {
    // Fixture projects reuse the production cards (same slugs); notes need their own.
    const n = await writeShareImages(projects, set.out, notes.notes, (r) => r.startsWith('/notes'));
    console.log(`content: ${n} fixture share images → ${set.out}/og/`);
  }
}
for (const e of errors) console.error(`✗ ${e}`);
if (errors.length) process.exit(1);
