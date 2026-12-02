// Content → src/generated/*.json (CLAUDE.md §8). Projects: content/projects/*.md (production) and
// tests/fixtures/content/projects/*.md (the `fixtures` build swaps projects.json for
// projects.fixtures.json). Any validation error fails the build; warnings are printed.
// Share images (FR-49) for every route → public/og/. Notes arrive in Week 4.
import { mkdirSync, writeFileSync } from 'node:fs';
import { checkMedia, loadProjects, placeholderProjects } from './projects';
import { writeShareImages } from './share-images';

const sets = [
  { dir: 'content/projects', media: 'public/media', out: 'src/generated/projects.json' },
  {
    dir: 'tests/fixtures/content/projects',
    media: 'tests/fixtures/content/media',
    out: 'src/generated/projects.fixtures.json',
  },
];

mkdirSync('src/generated', { recursive: true });
const errors: string[] = [];
for (const set of sets) {
  const { projects, errors: e } = await loadProjects(set.dir);
  const media = checkMedia(projects, set.media);
  errors.push(...e, ...media.errors);
  for (const w of media.warnings) console.warn(`⚠ ${w}`);
  writeFileSync(set.out, `${JSON.stringify(projects, null, 2)}\n`);
  console.log(`content: ${projects.length} projects → ${set.out}`);
  if (set.dir === 'content/projects') {
    console.log(`content: ${await writeShareImages(projects)} share images → public/og/`);
    // Rule 6: placeholders are a warning until launch week; STRICT_CONTENT=1 (Week 6) makes it an error.
    const ph = placeholderProjects(projects);
    const msg = `placeholder projects (replace before launch): ${ph.join(', ')}`;
    if (ph.length && process.env['STRICT_CONTENT'] === '1') errors.push(msg);
    else if (ph.length) console.warn(`⚠ ${msg}`);
  }
}
writeFileSync('src/generated/notes.json', '[]\n');
for (const e of errors) console.error(`✗ ${e}`);
if (errors.length) process.exit(1);
