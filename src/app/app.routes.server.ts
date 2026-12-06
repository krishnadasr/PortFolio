import { RenderMode, ServerRoute } from '@angular/ssr';
import { PROJECTS } from '@content/projects';
import { HAS_NOTES, NOTES } from '@content/notes';

/** Every route is prerendered (SSG); one page per published project (FR-28) and note (FR-47). */
export const serverRoutes: ServerRoute[] = [
  {
    path: 'work/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PROJECTS.map((p) => ({ slug: p.slug })),
  },
  ...(HAS_NOTES
    ? [
        {
          path: 'notes/:slug',
          renderMode: RenderMode.Prerender as const,
          getPrerenderParams: async () => NOTES.map((n) => ({ slug: n.slug })),
        },
      ]
    : []),
  { path: '**', renderMode: RenderMode.Prerender },
];
