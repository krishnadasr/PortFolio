// ⌘K command list and filter (FR-39). Pure: no Angular, no DOM; unit-tested in commands.spec.ts.
import type { NavItem, Note, Project } from '@content/types';

export type CommandGroup = 'actions' | 'goto' | 'projects' | 'notes' | 'links';
export const GROUP_ORDER: readonly CommandGroup[] = [
  'actions',
  'goto',
  'projects',
  'notes',
  'links',
];

export type CommandRun =
  | { kind: 'copy-email' }
  | { kind: 'theme' }
  | { kind: 'href'; href: string; external?: boolean; download?: boolean };

export interface Command {
  id: string;
  group: CommandGroup;
  label: string;
  keywords: string[];
  /** One glyph in the row's icon tile (board). */
  icon: string;
  /** Shortcut shown on the right (board: "T", "G C", "G W"). */
  hint?: string;
  run: CommandRun;
}

export interface CommandCopy {
  copyEmail: string;
  book: string;
  themeTo: { light: string; dark: string };
  resume: string;
  allWork: string;
}

export interface CommandSources {
  copy: CommandCopy;
  theme: 'dark' | 'light';
  nav: NavItem[];
  projects: Pick<Project, 'slug' | 'title'>[];
  notes: Pick<Note, 'slug' | 'title'>[];
  links: { github: string; linkedin: string; cal: string; resume: string };
}

/** Board shortcuts for go-to rows. */
const GO_HINT: Record<string, string> = { contact: 'G C', work: 'G W' };
/** Board order of the go-to rows that it draws (Contact, Work), then the rest of the nav. */
const GO_FIRST = ['contact', 'work'];

export function buildCommands(s: CommandSources): Command[] {
  const nav = [...s.nav].sort((a, b) => rank(GO_FIRST, a.id) - rank(GO_FIRST, b.id));
  return [
    {
      id: 'copy-email',
      group: 'actions',
      label: s.copy.copyEmail,
      keywords: ['mail', 'address'],
      icon: '@',
      run: { kind: 'copy-email' },
    },
    {
      id: 'book',
      group: 'actions',
      label: s.copy.book,
      keywords: ['calendar', 'meeting', 'cal'],
      icon: '☏',
      run: { kind: 'href', href: s.links.cal, external: true },
    },
    {
      id: 'theme',
      group: 'actions',
      label: s.copy.themeTo[s.theme === 'dark' ? 'light' : 'dark'],
      keywords: ['dark', 'light', 'mode'],
      icon: '◐',
      hint: 'T',
      run: { kind: 'theme' },
    },
    ...nav.map((n): Command => ({
      id: `go-${n.id}`,
      group: 'goto',
      label: n.label,
      keywords: ['section'],
      icon: '→',
      hint: GO_HINT[n.id],
      run: { kind: 'href', href: `/#${n.id}` },
    })),
    {
      id: 'all-work',
      group: 'goto',
      label: s.copy.allWork,
      keywords: ['projects', 'portfolio', 'page'],
      icon: '→',
      run: { kind: 'href', href: '/work' },
    },
    ...s.projects.map((p): Command => ({
      id: `project-${p.slug}`,
      group: 'projects',
      label: p.title,
      keywords: ['project', 'case study'],
      icon: '→',
      run: { kind: 'href', href: `/work/${p.slug}` },
    })),
    ...s.notes.map((n): Command => ({
      id: `note-${n.slug}`,
      group: 'notes',
      label: n.title,
      keywords: ['note', 'article', 'blog'],
      icon: '→',
      run: { kind: 'href', href: `/notes/${n.slug}` },
    })),
    {
      id: 'resume',
      group: 'links',
      label: s.copy.resume,
      keywords: ['cv', 'pdf'],
      icon: '↓',
      run: { kind: 'href', href: s.links.resume, download: true },
    },
    {
      id: 'github',
      group: 'links',
      label: 'GitHub',
      keywords: ['repo', 'source', 'git'],
      icon: '↗',
      run: { kind: 'href', href: s.links.github, external: true },
    },
    {
      id: 'linkedin',
      group: 'links',
      label: 'LinkedIn',
      keywords: ['profile', 'social'],
      icon: '↗',
      run: { kind: 'href', href: s.links.linkedin, external: true },
    },
  ];
}

function rank(first: string[], id: string): number {
  const i = first.indexOf(id);
  return i < 0 ? first.length : i;
}

const words = (c: Command) => [c.label, ...c.keywords].join(' ').toLowerCase();

/**
 * Case-insensitive substring match on label + keywords. Groups keep their order; inside a group,
 * word-prefix matches come first, then the rest, each in list order. Empty query: everything.
 */
export function filterCommands(list: Command[], query: string): Command[] {
  const q = query.trim().toLowerCase();
  if (!q) return list;
  const prefix = (c: Command) =>
    words(c)
      .split(/[^\p{L}\p{N}]+/u)
      .some((w) => w.startsWith(q));
  return list
    .map((c, i) => ({ c, i, hit: words(c).includes(q), first: prefix(c) }))
    .filter((x) => x.hit)
    .sort(
      (a, b) =>
        GROUP_ORDER.indexOf(a.c.group) - GROUP_ORDER.indexOf(b.c.group) ||
        Number(b.first) - Number(a.first) ||
        a.i - b.i,
    )
    .map((x) => x.c);
}

/** ↑/↓ with wrap-around. */
export function step(index: number, delta: number, length: number): number {
  return length ? (((index + delta) % length) + length) % length : 0;
}
