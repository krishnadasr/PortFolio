import type { Profile, SiteConfig } from './types';

/** FR-22: the policy's paragraphs, filled from the site's services so a provider switch updates them. */
export function privacySections(
  copy: Profile['privacy'],
  site: Pick<SiteConfig, 'services' | 'email'>,
): { heading: string; text: string }[] {
  const vars: Record<string, string> = { ...site.services, email: site.email };
  return copy.sections.map(({ heading, text }) => ({
    heading,
    text: text.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m),
  }));
}
