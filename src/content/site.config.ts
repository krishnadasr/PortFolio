import type { SiteConfig } from './types';

/**
 * The only place the brand name and domain live (CLAUDE.md §8).
 * Every value in brackets or on example.com is a placeholder until the owner sends real data
 * (see docs/CONTENT-REVIEW.md).
 */
export const SITE: SiteConfig = {
  name: '[Your Name]',
  domain: 'example.com',
  city: '[City, Kerala]',
  timezone: 'Asia/Kolkata',
  email: '[you@email.com]',
  calLink: 'https://cal.com/[you]',
  githubUrl: 'https://github.com/[you]',
  linkedinUrl: 'https://www.linkedin.com/in/[you]',
  resumeUrl: '/resume.pdf',
  turnstileSiteKey: '[TURNSTILE_SITE_KEY]',
};
