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
  name: Variant;
  /** Desktop list (Services skill groups, JSON-LD knowsAbout). */
  items: string[];
  /** The mobile board's list. */
  short: string[];
}

export interface Service {
  n: string;
  /** `short`: the mobile board's name. */
  name: Variant;
  /** One-line outcome. */
  line: string;
  /** "What you get"; hidden when missing. */
  includes?: string[];
  timeline?: string;
  /** Optional (FR-15): the STARTING FROM card is hidden without it. */
  price?: string;
}

export interface Fact {
  k: Variant;
  v: Variant;
}

/** About stat card; `value: null` hides the card (rule 6). */
export interface Stat {
  value: string | null;
  /** Amber "+" after the value. */
  plus?: boolean;
  label: Variant;
  /** The mobile board shows only the first two stats. */
  desktopOnly?: boolean;
}

export interface Step {
  n: string;
  name: string;
  text: string;
  short: string;
}

export interface Testimonial {
  /** `short`: the mobile board's quote. */
  quote: Variant;
  name: string;
  role: string;
  company: string;
  photo?: string;
  link?: string;
  /** A production build fails on `placeholder` (rule 6). */
  source: 'real' | 'placeholder';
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
  /** `label`: accessible name of the strip (FR-46). */
  marquee: { label: string; words: string[] };
  about: {
    label: string;
    /** h2 = lead (mobile drops "design and") + muted middle + tail. */
    heading: { lead: Variant; muted: string; tail: string };
    /** Desktop: two paragraphs; `short`: the mobile board's single paragraph. */
    bio: { text: string[]; short: string };
    stats: Stat[];
  };
  /** `name`: accessible name of the mobile compact list. */
  howIWork: { label: string; name: string; heading: string; hint: string; fallback: string };
  steps: Step[];
  recruiters: {
    label: string;
    heading: string;
    resume: string;
    copyEmail: string;
    copied: string;
    /** Live-region message after a successful copy. */
    announce: string;
  };
  facts: Fact[];
  servicesSection: {
    label: string;
    heading: string;
    includes: string;
    timeline: Variant;
    price: Variant;
    cta: string;
  };
  services: Service[];
  skills: Skill[];
  kindWords: { label: string; heading: string };
  /** 02 Selected work (home), the /work page and the project page chrome. */
  work: {
    label: string;
    heading: string;
    /** Accessible names of the filter and view groups. */
    filtersLabel: string;
    viewLabel: string;
    all: string;
    grid: string;
    list: string;
    featured: string;
    readCaseStudy: string;
    viewAll: string;
    loadMore: string;
    /** Empty filter result (FR-26). */
    empty: string;
    /** Live-region message; `{n}` = count. */
    count: string;
    playing: string;
    /** Project page. */
    allWork: string;
    live: string;
    code: string;
    walkthrough: string;
    playWalkthrough: string;
    playPreview: string;
    keyFeatures: string;
    techStack: string;
    previous: string;
    next: string;
    galleryHint: { desktop: string; mobile: string; detail: string };
    /** Project page meta grid (board labels). */
    facts: { role: string; timeline: string; type: string; stack: string };
    /** Accessible names of project-page regions and the lightbox (self-written, CONTENT-REVIEW). */
    regions: { results: string; story: string; more: string; gallery: string };
    lightbox: { label: string; close: string; prev: string; next: string; counter: string };
    cta: { heading: string[]; button: string };
    /** /work page meta description. */
    pageDescription: string;
  };
  /** 05 Notes (FR-47); the section, /notes and every link to them exist only with a published note. */
  notes: {
    label: string;
    heading: string;
    all: string;
    read: string;
    allNotes: string;
    newer: string;
    older: string;
    regions: { more: string };
    /** /notes meta description and the RSS channel description. */
    pageDescription: string;
  };
  /** Hidden (absent from the DOM) until real ones exist (rule 6, FR-48). */
  testimonials: Testimonial[];
  logos: string[];
  now: NowLine;
  footer: { builtWith: string; commandHint: string; backToTop: string };
  /** Share images (FR-49): site label and per-page subtitles (self-written, CONTENT-REVIEW). */
  share: {
    label: string;
    caseStudy: string;
    home: string;
    work: string;
    privacy: string;
    notFound: string;
    note: string;
    notes: string;
  };
  mobileMenu: { contactLine: string; themeLabel: string };
  /** 06 Contact (FR-16–20): board copy, plus self-written errors and states (CONTENT-REVIEW). */
  contact: {
    label: string;
    heading: string;
    headingAcc: string;
    timeIntro: string;
    timeIn: string;
    replyLong: string;
    replyShort: string;
    book: string;
    copyEmail: string;
    copied: string;
    copiedAnnounce: string;
    emailRow: string;
    intro: string;
    name: string;
    namePlaceholder: string;
    email: string;
    lookingFor: string;
    /** Labels for LOOKING_FOR values, board order. */
    types: Record<'website' | 'web-app' | 'landing-page' | 'hire', string>;
    choose: string;
    budget: string;
    /** Budget options: the owner's ranges; none yet, so only the board's placeholder shows. */
    budgetPlaceholder: string;
    budgets: string[];
    message: string;
    messagePlaceholder: string;
    send: string;
    sending: string;
    honeypot: string;
    errors: {
      name: string;
      /** Followed by SAMPLE_EMAIL.hint. */
      email: string;
      type: string;
      messageShort: string;
      messageLong: string;
      budget: string;
      /** "{fields}" = the invalid fields' labels. */
      summary: string;
    };
    success: string;
    failure: string;
    noScript: string;
  };
  /** ⌘K command menu (FR-39): board copy plus self-written labels (CONTENT-REVIEW). */
  commandMenu: {
    label: string;
    placeholder: string;
    esc: string;
    groups: Record<'actions' | 'goto' | 'projects' | 'notes' | 'links', string>;
    copyEmail: string;
    book: string;
    themeTo: { light: string; dark: string };
    resume: string;
    allWork: string;
    copied: string;
    keys: string;
    loads: string;
    /** "~{n} KB": the menu chunk's gzipped size, checked by tests/e2e/command-menu.spec.ts. */
    sizeKb: number;
    /** "{q}" = the query. */
    noResults: string;
  };
  /** FR-44: the console greeting (self-written, reviewed: false). */
  greeting: { hello: string; stack: string; repo: string; available: string };
  /** Utility board (FR-22, FR-23). Privacy paragraphs take {form}, {analytics}, {email} from SITE. */
  notFound: { title: string; text: string; cta: string; avatarDark: string; avatarLight: string };
  privacy: {
    updated: string;
    title: string;
    sections: { heading: string; text: string }[];
  };
}

export type ProjectType = 'website' | 'web-app' | 'landing-page' | 'e-commerce';

/** An image shipped as AVIF + WebP at 800 and 1600 px wide (`<src>-<w>.avif|webp`). */
export interface Shot {
  src: string;
  alt: string;
  width: number;
  height: number;
}

/** One case-study block: "01 — THE PROBLEM" + headline + 2–3 sentences (build-time HTML). */
export interface ProjectSection {
  label: string;
  heading: string;
  html: string;
}

/**
 * A project (FR-28): `content/projects/<slug>.md` → `src/generated/projects.json` (scripts/projects.ts).
 * Missing media or metrics hide their blocks (rule 6); `placeholder` marks board copy to replace.
 */
export interface Project {
  title: string;
  slug: string;
  type: ProjectType;
  /** `'[YEAR]'` only on placeholder projects. */
  year: number | string;
  client: string;
  /** One sentence: project page intro and meta description. */
  summary: string;
  /** Featured card line (falls back to `result`). */
  pitch?: string;
  /** One-line result: cards, grid, share image. */
  result: string;
  role: string;
  timeline: string;
  stack: string[];
  /** Short stack for the meta grid and the featured card (falls back to the first three). */
  stackShort?: string;
  featured: boolean;
  order: number;
  links: { live?: string; source?: string };
  media: {
    /** 16:10 still of the site; without it the CSS browser-frame mock is drawn. */
    poster?: Shot;
    /** FR-24: 6–8 s silent loop, WebM + MP4, about 1 MB. */
    peek?: { webm: string; mp4: string; seconds: number };
    /** FR-30: any URL + a VTT captions track. */
    walkthrough?: { src: string; captions: string; seconds: number };
    /** FR-32: desktop screenshot, mobile view, detail. */
    gallery: Shot[];
  };
  /** Only measured values; each badge or block is hidden without its value (FR-31, FR-42). */
  metrics: {
    lighthouse?: number;
    lcp?: string;
    cls?: string;
    a11y?: number;
    /** A short business proof for the featured card, e.g. "+32% LEADS". */
    proof?: string;
    results?: { value: string; label: string }[];
  };
  placeholder: boolean;
  published: boolean;
  reviewed: boolean;
  story: ProjectSection[];
  /** "Key features" list items (inline HTML). */
  features: string[];
  /** Slugs of the neighbours by `order`, wrapping around (FR-33). */
  prev: string;
  next: string;
}

/** One note (FR-47): content/notes/<slug>.md → src/generated/notes.json (newest first). */
export interface Note {
  title: string;
  slug: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  /** max(1, ceil(words / 220)). */
  readingMinutes: number;
  summary: string;
  tags: string[];
  published: boolean;
  reviewed: boolean;
  /** Neighbours by date (newer, older), null at either end. */
  newer: string | null;
  older: string | null;
}

/** A note's rendered body (Markdown → HTML, code highlighted at build time). */
export type NoteBodies = Record<string, string>;

export interface SiteConfig {
  name: string;
  domain: string;
  city: string;
  /** HomeMobile's shorter city in the local-time pill. */
  cityShort: string;
  timezone: string;
  email: string;
  calLink: string;
  githubUrl: string;
  linkedinUrl: string;
  whatsappUrl?: string;
  resumeUrl: string;
  turnstileSiteKey: string;
  /** Services the privacy policy names (FR-22): switching one updates the policy text. */
  services: { form: string; analytics: string };
  /** Cloudflare Web Analytics beacon token (public). Absent → the beacon is not loaded. */
  analyticsToken?: string;
  /** Origin that hosts walkthrough videos, if not this site (added to CSP media-src). */
  videoHost?: string;
  /** Search-engine ownership tokens (meta tags); absent → not rendered. */
  verification?: { google?: string; bing?: string };
}

/**
 * Everything the owner provides, generated from content/owner.yml by `npm run content`
 * (scripts/owner.ts → src/generated/owner.ts). `site.config.ts` and `profile.ts` re-export it.
 */
export interface Owner {
  site: SiteConfig;
  profile: Pick<
    Profile,
    | 'nameLines'
    | 'monogram'
    | 'availability'
    | 'roleLine'
    | 'roleLineShort'
    | 'facts'
    | 'now'
    | 'skills'
    | 'services'
    | 'testimonials'
    | 'logos'
  > & {
    bio: Profile['about']['bio'];
    stats: Profile['about']['stats'];
    marqueeWords: string[];
    budgets: string[];
    /** Contact copy that carries the reply time. */
    reply: { long: string; short: string; success: string };
  };
}
