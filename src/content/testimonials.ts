import { OWNER } from '../generated/owner';
import type { Testimonial } from './types';

/**
 * Testimonials and client logos (FR-48), from content/owner.yml. Empty until the owner sends real
 * ones (rule 6): the Kind words section is then absent from the DOM. The `fixtures` build
 * configuration replaces this file with tests/fixtures/content/testimonials.ts.
 */
export const TESTIMONIALS: Testimonial[] = OWNER.profile.testimonials;
export const LOGOS: string[] = OWNER.profile.logos;
