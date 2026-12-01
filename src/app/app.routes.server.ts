import { RenderMode, ServerRoute } from '@angular/ssr';

/** Every route is prerendered (SSG). */
export const serverRoutes: ServerRoute[] = [{ path: '**', renderMode: RenderMode.Prerender }];
