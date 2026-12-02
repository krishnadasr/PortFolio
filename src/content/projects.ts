import type { Project, ProjectType } from './types';
import data from '../generated/projects.json';

/**
 * Projects, ordered, from `npm run content` (scripts/projects.ts validates them). The `fixtures` build
 * swaps in tests/fixtures/content/projects (angular.json).
 */
export const PROJECTS = data as Project[];

export const FEATURED = PROJECTS.find((p) => p.featured);

/** Board labels: "WEB APP", filter "Web apps", meta "Web app". */
export const TYPE_LABEL: Record<ProjectType, { tag: string; filter: string; name: string }> = {
  website: { tag: 'WEBSITE', filter: 'Websites', name: 'Website' },
  'web-app': { tag: 'WEB APP', filter: 'Web apps', name: 'Web app' },
  'landing-page': { tag: 'LANDING PAGE', filter: 'Landing pages', name: 'Landing page' },
  'e-commerce': { tag: 'E-COMMERCE', filter: 'E-commerce', name: 'E-commerce' },
};

export function projectBySlug(slug: string): Project | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
