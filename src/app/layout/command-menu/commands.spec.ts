import { buildCommands, filterCommands, step, type CommandSources } from './commands';

const sources = (over: Partial<CommandSources> = {}): CommandSources => ({
  copy: {
    copyEmail: 'Copy email',
    book: 'Book a 15-min call',
    themeTo: { light: 'Switch to light theme', dark: 'Switch to dark theme' },
    resume: 'Download resume',
    allWork: 'All projects',
  },
  theme: 'dark',
  nav: [
    { label: 'About', id: 'about' },
    { label: 'Work', id: 'work' },
    { label: 'Services', id: 'services' },
    { label: 'Contact', id: 'contact' },
  ],
  projects: [
    { slug: 'project-name', title: '[Project name]' },
    { slug: 'project-2', title: '[Project 2]' },
  ],
  notes: [],
  links: {
    github: 'https://github.com/x',
    linkedin: 'https://linkedin.com/in/x',
    cal: 'https://cal.com/x',
    resume: '/resume.pdf',
  },
  ...over,
});

const labels = (q: string, s = sources()) =>
  filterCommands(buildCommands(s), q).map((c) => c.label);

describe('command menu: commands', () => {
  it('board order: actions, then Contact and Work first in GO TO', () => {
    const all = buildCommands(sources());
    expect(all.slice(0, 5).map((c) => c.label)).toEqual([
      'Copy email',
      'Book a 15-min call',
      'Switch to light theme',
      'Contact',
      'Work',
    ]);
    expect([...new Set(all.map((c) => c.group))]).toEqual(['actions', 'goto', 'projects', 'links']);
    expect(all.find((c) => c.id === 'go-contact')?.hint).toBe('G C');
    expect(all.find((c) => c.id === 'go-work')?.hint).toBe('G W');
  });

  it('the theme label follows the current theme', () => {
    expect(labels('', sources({ theme: 'light' }))).toContain('Switch to dark theme');
  });

  it('adds a NOTES group only when notes exist', () => {
    const s = sources({ notes: [{ slug: 'a', title: 'A note' }] });
    expect(
      buildCommands(s)
        .filter((c) => c.group === 'notes')
        .map((c) => c.run),
    ).toEqual([{ kind: 'href', href: '/notes/a' }]);
  });
});

describe('command menu: filter', () => {
  it('"" → every command', () => expect(labels('')).toHaveLength(buildCommands(sources()).length));
  it('"co" → Copy email, Contact (word prefix, group order)', () =>
    expect(labels('co')).toEqual(['Copy email', 'Contact']));
  it('"git" → GitHub', () => expect(labels('git')).toEqual(['GitHub']));
  it('"zzz" → nothing', () => expect(labels('zzz')).toEqual([]));
  it('is case-insensitive and matches keywords', () => {
    expect(labels('CV')).toEqual(['Download resume']);
    expect(labels('  WORK ')).toEqual(['Work']);
  });
  it('puts word-prefix matches before inner matches inside a group', () => {
    // "ork" is inside "Work" only; "pro" starts "projects" (All projects keyword) and "[Project …]".
    expect(labels('ork')).toEqual(['Work']);
    expect(labels('pro')).toEqual(['All projects', '[Project name]', '[Project 2]', 'LinkedIn']);
  });
});

describe('command menu: keys', () => {
  it('↓ N + 1 times from row 1 → row 2; then ↑ twice → the last row', () => {
    const n = 6;
    let i = 0;
    for (let k = 0; k < n + 1; k++) i = step(i, 1, n);
    expect(i).toBe(1);
    i = step(step(i, -1, n), -1, n);
    expect(i).toBe(n - 1);
    expect(step(0, 1, 0)).toBe(0);
  });
});
