import { RenderMode, ServerRoute } from '@angular/ssr';
import { PROJECTS } from '@content/projects';

/** Every route is prerendered (SSG); one page per published project (FR-28). */
export const serverRoutes: ServerRoute[] = [
  {
    path: 'work/:slug',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => PROJECTS.map((p) => ({ slug: p.slug })),
  },
  { path: '**', renderMode: RenderMode.Prerender },
];
