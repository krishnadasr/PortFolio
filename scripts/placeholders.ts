// `npm run content:check` (week-5 Task 6): every placeholder still in the content, grouped by
// "Blocks launch" / "Nice to have", each with its file and field. Pure over a root folder, so the
// tests run it on fixture trees; scripts/content-check.ts prints it and writes docs/PLACEHOLDERS.md.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import matter from 'gray-matter';
import { parse } from 'yaml';

export type Group = 'blocks' | 'nice';
export interface Finding {
  group: Group;
  file: string;
  field: string;
  text: string;
}

export const GROUP_TITLE: Record<Group, string> = {
  blocks: 'Blocks launch',
  nice: 'Nice to have',
};

const BRACKET = /\[[^\]\n]*\]/;
const FAKE_LINK = /(?:^|[/.])example\.(?:com|org|net)\b|github\.com\/\[|linkedin\.com\/in\/\[/i;
/** Cloudflare's Turnstile test site keys always pass: fine for tests, never for launch. */
const TEST_TURNSTILE = /^[123]x0{20}A[AB]$/;
/** owner.yml fields that may stay empty: an empty one is only "nice to have". */
const OPTIONAL =
  /^(links\.whatsapp|providers\.(cloudflareAnalyticsToken|videoHost)|verification\.\w+|testimonials|logos|budgets)$/;

const at = (path: string, k: string | number) =>
  typeof k === 'number' ? `${path}[${k}]` : path ? `${path}.${k}` : k;

/** Every string leaf of a parsed YAML/front-matter value, with its path. */
function leaves(v: unknown, path = ''): { path: string; value: unknown }[] {
  if (Array.isArray(v))
    return v.length ? v.flatMap((x, i) => leaves(x, at(path, i))) : [{ path, value: v }];
  if (v && typeof v === 'object' && !(v instanceof Date))
    return Object.entries(v).flatMap(([k, x]) => leaves(x, at(path, k)));
  return [{ path, value: v }];
}

function owner(root: string, out: Finding[]): { resume?: string } {
  const file = 'content/owner.yml';
  if (!existsSync(join(root, file))) {
    out.push({ group: 'blocks', file, field: '(file)', text: 'missing' });
    return {};
  }
  const y = (parse(readFileSync(join(root, file), 'utf8')) ?? {}) as Record<string, unknown>;
  for (const { path, value } of leaves(y)) {
    const empty = value === '' || value === null || (Array.isArray(value) && !value.length);
    if (empty) {
      out.push({
        group: OPTIONAL.test(path) ? 'nice' : 'blocks',
        file,
        field: path,
        text: 'empty',
      });
    } else if (typeof value === 'string' && BRACKET.test(value))
      out.push({ group: 'blocks', file, field: path, text: value });
    else if (typeof value === 'string' && FAKE_LINK.test(value))
      out.push({ group: 'blocks', file, field: path, text: value });
    else if (path === 'providers.turnstileSiteKey' && TEST_TURNSTILE.test(String(value)))
      out.push({
        group: 'blocks',
        file,
        field: path,
        text: `${String(value)} (Cloudflare test key)`,
      });
  }
  return { resume: typeof y['resume'] === 'string' ? y['resume'] : undefined };
}

/** Projects and notes: placeholder files, bracketed or fake values, and `reviewed: false`. */
function markdown(root: string, dir: string, out: Finding[]): void {
  if (!existsSync(join(root, dir))) return;
  for (const f of readdirSync(join(root, dir))
    .filter((x) => x.endsWith('.md'))
    .sort()) {
    const file = `${dir}/${f}`;
    const raw = readFileSync(join(root, file), 'utf8');
    const { data } = matter(raw);
    if (data['published'] === false) continue; // drafts never ship
    if (data['placeholder'] === true) {
      out.push({
        group: 'blocks',
        file,
        field: 'placeholder',
        text: 'placeholder project (board copy)',
      });
      continue; // one line per placeholder project, not one per bracket
    }
    for (const { path, value } of leaves(data))
      if (typeof value === 'string' && (BRACKET.test(value) || FAKE_LINK.test(value)))
        out.push({ group: 'blocks', file, field: path, text: value });
    // First bracket in the body, by its line in the file (after the closing ---).
    const lines = raw.split(/\r?\n/);
    const fmEnd = lines.indexOf('---', 1);
    const hit = lines.findIndex((l, i) => i > fmEnd && BRACKET.test(l));
    if (hit >= 0)
      out.push({ group: 'blocks', file, field: `line ${hit + 1}`, text: lines[hit]?.trim() ?? '' });
    if (data['reviewed'] === false)
      out.push({
        group: 'blocks',
        file,
        field: 'reviewed',
        text: 'false: read it, then set reviewed: true',
      });
  }
}

/** Board UI copy still in brackets (privacy date and texts, Contact budget hint…). */
function uiCopy(root: string, out: Finding[]): void {
  const file = 'src/content/profile.ts';
  if (!existsSync(join(root, file))) return;
  readFileSync(join(root, file), 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const m = /^\s*(\w+):\s*'([^']*\[[^\]]*\][^']*)'/.exec(line);
      if (m)
        out.push({
          group: 'blocks',
          file: `${file}:${i + 1}`,
          field: m[1] ?? '',
          text: m[2] ?? '',
        });
    });
}

export function collect(root = '.'): Finding[] {
  const out: Finding[] = [];
  const { resume } = owner(root, out);
  if (resume && !existsSync(join(root, 'public', resume)))
    out.push({ group: 'blocks', file: `public/${resume}`, field: 'resume', text: 'file missing' });
  markdown(root, 'content/projects', out);
  markdown(root, 'content/notes', out);
  uiCopy(root, out);
  return out;
}

/** `--strict` fails while anything blocks launch. */
export const exitCode = (findings: Finding[], strict: boolean): number =>
  strict && findings.some((f) => f.group === 'blocks') ? 1 : 0;

const cell = (s: string) => s.replace(/\|/g, '\\|');

/** docs/PLACEHOLDERS.md (no timestamps, so it only changes when the content does). */
export function report(findings: Finding[]): string {
  const parts = [
    '# Placeholders still in the site',
    '',
    'Generated by `npm run content:check`; do not edit. At launch `npm run content:check -- --strict` must pass (no "Blocks launch" rows). How to fill each one: `content/HOW-TO-ADD-CONTENT.md`.',
  ];
  for (const g of ['blocks', 'nice'] as const) {
    const rows = findings.filter((f) => f.group === g);
    parts.push('', `## ${GROUP_TITLE[g]} (${rows.length})`, '');
    if (!rows.length) parts.push('None.');
    else
      parts.push(
        '| File | Field | Now |',
        '|---|---|---|',
        ...rows.map((f) => `| \`${cell(f.file)}\` | \`${cell(f.field)}\` | ${cell(f.text)} |`),
      );
  }
  return `${parts.join('\n')}\n`;
}
