import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { collect, exitCode, report } from './placeholders';

/** A content tree: owner.yml, projects, optionally the resume. */
function tree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'pf-check-'));
  for (const [f, text] of Object.entries(files)) {
    mkdirSync(join(root, f, '..'), { recursive: true });
    writeFileSync(join(root, f), text);
  }
  return root;
}
const realOwner = [
  'name: Ann Lee',
  'email: ann@lee.dev',
  'domain: lee.dev',
  'resume: resume.pdf',
  'links:',
  '  github: https://github.com/annlee',
  "  whatsapp: ''",
  'providers:',
  '  turnstileSiteKey: 0x4AAAAAAABkMYinukE8nzY',
  '',
].join('\n');
const realProject =
  '---\ntitle: Shop\nlinks:\n  live: https://shop.dev/\nplaceholder: false\npublished: true\nreviewed: true\n---\n\n## The problem\n\nReal words.\n';

describe('content:check', () => {
  it('lists three kinds of placeholder with their file and field', () => {
    const root = tree({
      'content/owner.yml': realOwner.replace('ann@lee.dev', "'[you@email.com]'"),
      'content/projects/board.md':
        '---\ntitle: "[Project 2]"\nplaceholder: true\npublished: true\n---\n',
      'content/projects/shop.md': realProject.replace('https://shop.dev/', 'https://example.com/'),
      // no public/resume.pdf
    });
    const found = collect(root);
    expect(found).toEqual(
      expect.arrayContaining([
        { group: 'blocks', file: 'content/owner.yml', field: 'email', text: '[you@email.com]' },
        {
          group: 'blocks',
          file: 'content/projects/board.md',
          field: 'placeholder',
          text: 'placeholder project (board copy)',
        },
        {
          group: 'blocks',
          file: 'content/projects/shop.md',
          field: 'links.live',
          text: 'https://example.com/',
        },
        { group: 'blocks', file: 'public/resume.pdf', field: 'resume', text: 'file missing' },
        { group: 'nice', file: 'content/owner.yml', field: 'links.whatsapp', text: 'empty' },
      ]),
    );
    expect(exitCode(found, false)).toBe(0);
    expect(exitCode(found, true)).toBe(1);
    const md = report(found);
    expect(md).toContain('## Blocks launch (4)');
    expect(md).toContain('| `content/owner.yml` | `email` | [you@email.com] |');
  });

  it('a clean tree passes --strict; nice-to-have items never fail it', () => {
    const root = tree({
      'content/owner.yml': realOwner,
      'content/projects/shop.md': realProject,
      'content/notes/draft.md': '---\ntitle: "[Draft]"\npublished: false\n---\n',
      'public/resume.pdf': '%PDF-1.4',
    });
    const found = collect(root);
    expect(found.filter((f) => f.group === 'blocks')).toEqual([]);
    expect(found).toEqual([
      { group: 'nice', file: 'content/owner.yml', field: 'links.whatsapp', text: 'empty' },
    ]);
    expect(exitCode(found, true)).toBe(0);
  });

  it('flags test keys, reviewed: false, body brackets and bracketed UI copy', () => {
    const root = tree({
      'content/owner.yml': realOwner.replace('0x4AAAAAAABkMYinukE8nzY', '1x00000000000000000000AA'),
      'content/projects/shop.md': realProject
        .replace('reviewed: true', 'reviewed: false')
        .replace('Real words.', '[2–3 sentences]'),
      'public/resume.pdf': '%PDF',
      'src/content/profile.ts': "  privacy: {\n    updated: 'Last updated: [DATE]',\n",
    });
    expect(
      collect(root)
        .map((f) => `${f.file} ${f.field}`)
        .sort(),
    ).toEqual(
      [
        'content/owner.yml providers.turnstileSiteKey',
        'content/owner.yml links.whatsapp',
        'content/projects/shop.md line 12',
        'content/projects/shop.md reviewed',
        'src/content/profile.ts:2 updated',
      ].sort(),
    );
  });

  it('the CLI writes docs/PLACEHOLDERS.md; --strict sets the exit code', () => {
    const root = tree({ 'content/owner.yml': "name: '[Your Name]'\n" });
    const tsx = resolve('node_modules/tsx/dist/cli.mjs');
    const script = resolve('scripts/content-check.ts');
    const run = (...args: string[]) =>
      spawnSync(process.execPath, [tsx, script, ...args], { cwd: root, encoding: 'utf8' });
    expect(run().status).toBe(0);
    expect(run('--strict').status).toBe(1);
    expect(existsSync(join(root, 'docs/PLACEHOLDERS.md'))).toBe(true);
    expect(readFileSync(join(root, 'docs/PLACEHOLDERS.md'), 'utf8')).toContain(
      '`name` | [Your Name]',
    );
  });
});
