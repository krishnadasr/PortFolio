import type { Testimonial } from '../../../src/content/types';

/**
 * Fixture testimonials (board placeholder copy) for the `fixtures` build: design-fidelity and e2e
 * tests render Kind words with these. Never used in the production build (postbuild rejects
 * `source: 'placeholder'`).
 */
const quote = {
  text: '[A real quote from a client about the result you delivered.]',
  short: '[A real quote from a client about the result.]',
};

export const TESTIMONIALS: Testimonial[] = [
  { quote, name: '[Client name]', role: '[Role', company: 'Company]', source: 'placeholder' },
  { quote, name: '[Client name]', role: '[Role', company: 'Company]', source: 'placeholder' },
];
export const LOGOS: string[] = ['[LOGO]', '[LOGO]', '[LOGO]', '[LOGO]'];
