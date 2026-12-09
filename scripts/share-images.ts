// Share images (FR-49, SEO-3): one 1200×630 PNG per route from the ShareImage.dc.html layout,
// rendered at build time with satori + resvg (devDependencies; nothing ships to the browser).
// Output: public/og/<route>.png (git-ignored), copied into dist by the Angular build.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { OG_SIZE, ogPath } from '../src/content/og';
import { PROFILE } from '../src/content/profile';
import { SITE } from '../src/content/site.config';
import type { Note, Project } from '../src/content/types';

export const OG = OG_SIZE;
/** Board: title 92 px / 0.95; long titles are clamped to 3 lines (no overflow). */
export const TITLE_LINES = 3;

const TYPE_TAG: Record<Project['type'], string> = {
  website: 'WEBSITE',
  'web-app': 'WEB APP',
  'landing-page': 'LANDING PAGE',
  'e-commerce': 'E-COMMERCE',
};

// ShareImage board colours (dark theme tokens).
const C = {
  bg: '#0B0B0D',
  text: '#F2F0EB',
  muted: '#A3A1A8',
  line: '#2A2A31',
  amber: '#F5B544',
  onAmber: '#1A1204',
};

export interface ShareCard {
  label: string;
  title: string;
  subtitle: string;
  badges: { text: string; acc: boolean }[];
}

export function projectCard(p: Project): ShareCard {
  const badges: ShareCard['badges'] = [];
  if (p.metrics.lighthouse !== undefined)
    badges.push({ text: `LIGHTHOUSE ${p.metrics.lighthouse}`, acc: true });
  if (p.metrics.lcp) badges.push({ text: `LCP ${p.metrics.lcp}`, acc: false });
  return {
    label: `${PROFILE.share.caseStudy} · ${TYPE_TAG[p.type]}`,
    title: p.title,
    subtitle: p.result,
    badges,
  };
}

interface Node {
  type: string;
  props: Record<string, unknown>;
}
const el = (type: string, style: Record<string, unknown>, children?: unknown): Node => ({
  type,
  props: { style, children },
});

function tree(card: ShareCard): Node {
  const mono = PROFILE.monogram;
  const pill = (text: string, acc: boolean) =>
    el(
      'span',
      {
        padding: '10px 16px',
        borderRadius: 999,
        border: `1px solid ${acc ? 'rgba(245,181,68,.4)' : C.line}`,
        color: acc ? C.amber : C.text,
      },
      text,
    );
  return el(
    'div',
    {
      // Board: content inside a 64/72 px padding, all within the 1200 × 630 canvas.
      boxSizing: 'border-box',
      width: OG.width,
      height: OG.height,
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '64px 72px',
      background: C.bg,
      color: C.text,
      fontFamily: 'Geist',
      overflow: 'hidden',
    },
    [
      el('div', {
        position: 'absolute',
        top: -200,
        right: -120,
        width: 620,
        height: 620,
        borderRadius: '50%',
        backgroundImage: 'radial-gradient(closest-side, rgba(245,181,68,.28), rgba(245,181,68,0))',
      }),
      el('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, [
        el('div', { display: 'flex', alignItems: 'center', gap: 14 }, [
          el(
            'div',
            {
              width: 48,
              height: 48,
              borderRadius: '50%',
              background: C.amber,
              color: C.onAmber,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'Geist Mono',
              fontWeight: 600,
              fontSize: 16,
            },
            mono,
          ),
          el('span', { fontSize: 22, fontWeight: 700 }, SITE.name),
        ]),
        el(
          'span',
          {
            fontFamily: 'Geist Mono',
            fontWeight: 500,
            fontSize: 15,
            letterSpacing: '0.12em',
            color: C.amber,
          },
          card.label,
        ),
      ]),
      el('div', { display: 'flex', flexDirection: 'column', gap: 18 }, [
        el(
          'div',
          {
            display: 'block',
            fontSize: 92,
            lineHeight: 0.95,
            fontWeight: 600,
            letterSpacing: '-0.05em',
            lineClamp: TITLE_LINES,
          },
          card.title,
        ),
        el('div', { display: 'block', fontSize: 28, color: C.muted, lineClamp: 1 }, card.subtitle),
      ]),
      el(
        'div',
        { display: 'flex', gap: 12, fontFamily: 'Geist Mono', fontWeight: 500, fontSize: 16 },
        [...card.badges.map((b) => pill(b.text, b.acc)), pill(SITE.domain, false)],
      ),
    ],
  );
}

const fontFile = (pkg: string, file: string) =>
  readFileSync(join('node_modules', '@fontsource', pkg, 'files', file));

let fonts: Parameters<typeof satori>[1]['fonts'] | undefined;
export function loadFonts() {
  fonts ??= [
    { name: 'Geist', data: fontFile('geist', 'geist-latin-400-normal.woff'), weight: 400 },
    { name: 'Geist', data: fontFile('geist', 'geist-latin-500-normal.woff'), weight: 500 },
    { name: 'Geist', data: fontFile('geist', 'geist-latin-600-normal.woff'), weight: 600 },
    // The board's <strong> name renders bold.
    { name: 'Geist', data: fontFile('geist', 'geist-latin-700-normal.woff'), weight: 700 },
    {
      name: 'Geist Mono',
      data: fontFile('geist-mono', 'geist-mono-latin-500-normal.woff'),
      weight: 500,
    },
    {
      name: 'Geist Mono',
      data: fontFile('geist-mono', 'geist-mono-latin-600-normal.woff'),
      weight: 600,
    },
  ];
  return fonts;
}

/** SVG (for tests: text bounds) and PNG for one card. */
export async function renderCard(card: ShareCard): Promise<{ svg: string; png: Buffer }> {
  const svg = await satori(tree(card) as never, { ...OG, fonts: loadFonts() });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: OG.width } }).render().asPng();
  return { svg, png };
}

/** A note's card: label "NOTE", title and summary on the ShareImage layout. */
export function noteCard(n: Note): ShareCard {
  return { label: PROFILE.share.note, title: n.title, subtitle: n.summary, badges: [] };
}

/** Every route's card: home, /work, /privacy, 404, each project, and /notes + each note if any. */
export function routeCards(projects: Project[], notes: Note[] = []): Record<string, ShareCard> {
  const site = (title: string, subtitle: string): ShareCard => ({
    label: PROFILE.share.label,
    title,
    subtitle,
    badges: [],
  });
  return {
    '/': site(SITE.name, PROFILE.share.home),
    '/work': site(PROFILE.work.heading, PROFILE.share.work),
    '/privacy': site('Privacy policy', PROFILE.share.privacy),
    '/404': site('Page not found', PROFILE.share.notFound),
    ...Object.fromEntries(projects.map((p) => [`/work/${p.slug}`, projectCard(p)])),
    ...(notes.length ? { '/notes': site(PROFILE.notes.heading, PROFILE.share.notes) } : {}),
    ...Object.fromEntries(notes.map((n) => [`/notes/${n.slug}`, noteCard(n)])),
  };
}

export async function writeShareImages(
  projects: Project[],
  outDir = 'public',
  notes: Note[] = [],
  only?: (route: string) => boolean,
): Promise<number> {
  const cards = Object.fromEntries(
    Object.entries(routeCards(projects, notes)).filter(([r]) => !only || only(r)),
  );
  for (const [route, card] of Object.entries(cards)) {
    const file = join(outDir, ogPath(route));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, (await renderCard(card)).png);
  }
  return Object.keys(cards).length;
}
