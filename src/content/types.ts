/** Content model (CLAUDE.md §8). Components read copy only through these types. */

/** Text that the boards render differently on mobile carries a `short` variant. */
export interface Variant {
  text: string;
  short?: string;
}

/** A run of text with an optional highlight tone (role line, headings). */
export interface TextPart {
  text: string;
  tone?: 'text' | 'acc' | 'muted';
  /** Rendered only on desktop (≥ 1024 px). */
  desktopOnly?: boolean;
}

export interface Link {
  label: string;
  href: string;
  external?: boolean;
}

export interface NavItem {
  label: string;
  /** Section id on the home page. */
  id: string;
}

export interface Skill {
  name: string;
  items: string[];
}

export interface Service {
  n: string;
  name: string;
  line: string;
  includes?: string;
  timeline?: string;
  from?: string;
}

export interface Fact {
  k: string;
  v: string;
}

export interface Step {
  n: string;
  name: string;
  text: string;
  short: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

export interface HeroChip {
  /** Plain text before the accent part. */
  text: string;
  accent?: string;
  /** Chips state facts: switch off if the real numbers differ (rule 6). */
  show: boolean;
  /** Which float loop the board uses. */
  loop: 'float' | 'float2';
  position: 'top-left' | 'mid-right' | 'bottom-left';
}

export interface NowLine {
  building: string;
  learning: string;
  reading: string;
}

export interface Profile {
  name: string;
  /** Hero h1 lines (the board breaks the name over two lines). */
  nameLines: string[];
  monogram: string;
  availability: Variant;
  roleLine: TextPart[];
  /** Mobile role line (board drops "and web apps"). */
  roleLineShort: TextPart[];
  ctaPrimary: string;
  ctaSecondary: string;
  speedProof: { lead: Variant; tail: Variant };
  avatarLabel: { dark: string; light: string };
  chips: HeroChip[];
  nav: NavItem[];
  marquee: string[];
  steps: Step[];
  facts: Fact[];
  services: Service[];
  skills: Skill[];
  testimonials: Testimonial[];
  now: NowLine;
  footer: { builtWith: string; commandHint: string; backToTop: string };
  mobileMenu: { contactLine: string; themeLabel: string };
  bio: string[];
}

export type ProjectType = 'website' | 'web-app' | 'landing-page' | 'e-commerce';

export interface Project {
  title: string;
  slug: string;
  type: ProjectType;
  year: number;
  client: string;
  summary: string;
  role: string;
  timeline: string;
  stack: string[];
  featured: boolean;
  order: number;
  links: { live: string; source?: string };
  media: {
    poster: string;
    peekWebm: string;
    peekMp4: string;
    walkthrough?: string;
    captions?: string;
    gallery: string[];
  };
  metrics: {
    lighthouse?: number;
    lcp?: string;
    cls?: string;
    a11y?: number;
    results?: string[];
  };
  published: boolean;
  reviewed: boolean;
  body: string;
}

export interface Note {
  title: string;
  slug: string;
  date: string;
  readingMinutes: number;
  summary: string;
  published: boolean;
  reviewed: boolean;
  body: string;
}

export interface SiteConfig {
  name: string;
  domain: string;
  city: string;
  timezone: string;
  email: string;
  calLink: string;
  githubUrl: string;
  linkedinUrl: string;
  whatsappUrl?: string;
  resumeUrl: string;
  turnstileSiteKey: string;
}
