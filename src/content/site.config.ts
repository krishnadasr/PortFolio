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
  cityShort: '[City]',
  timezone: 'Asia/Kolkata',
  email: '[you@email.com]',
  calLink: 'https://cal.com/[you]',
  githubUrl: 'https://github.com/[you]',
  linkedinUrl: 'https://www.linkedin.com/in/[you]',
  whatsappUrl: 'https://wa.me/[number]',
  resumeUrl: '/resume.pdf',
  // Cloudflare's always-pass test site key until the owner's key arrives (docs/CONTACT-SETUP.md).
  turnstileSiteKey: '1x00000000000000000000AA',
  // Board placeholders until the owner confirms the providers (docs/CONTACT-SETUP.md).
  services: { form: '[FORM SERVICE]', analytics: '[PROVIDER]' },
};
