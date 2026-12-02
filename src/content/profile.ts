import { SITE } from './site.config';
import { LOGOS, TESTIMONIALS } from './testimonials';
import type { Profile } from './types';

/** All home-page copy, verbatim from the approved boards (Home + HomeMobile). */
export const PROFILE: Profile = {
  name: SITE.name,
  nameLines: ['[Your', 'Name]'],
  monogram: 'YN',
  availability: {
    text: 'Open to freelance projects & full-time roles',
    short: 'Open to freelance & full-time',
  },
  roleLine: [
    { text: 'Web developer building ' },
    { text: 'fast, revenue-ready websites', tone: 'text' },
    { text: ' and web apps', desktopOnly: true },
    { text: ' that ' },
    { text: 'earn.', tone: 'acc' },
  ],
  roleLineShort: [
    { text: 'Web developer building ' },
    { text: 'fast, revenue-ready websites', tone: 'text' },
    { text: ' that ' },
    { text: 'earn.', tone: 'acc' },
  ],
  ctaPrimary: 'Hire me for a project',
  ctaSecondary: 'I’m hiring',
  speedProof: {
    lead: { text: 'THIS PAGE LOADED IN', short: 'LOADED IN' },
    tail: { text: 'MEASURED IN YOUR BROWSER', short: 'YOUR BROWSER' },
  },
  avatarLabel: {
    dark: `Animated illustration of ${SITE.name} waving`,
    light: `Animated illustration of ${SITE.name} in sunglasses`,
  },
  chips: [
    { text: '<angular />', show: true, loop: 'float2', position: 'top-left' },
    { text: 'Lighthouse ', accent: '100', show: true, loop: 'float', position: 'mid-right' },
    { text: 'LCP 0.9s ✓', show: true, loop: 'float2', position: 'bottom-left' },
  ],
  nav: [
    { label: 'About', id: 'about' },
    { label: 'Work', id: 'work' },
    { label: 'Services', id: 'services' },
    { label: 'Notes', id: 'notes' },
    { label: 'Contact', id: 'contact' },
  ],
  marquee: {
    label: 'Skills',
    words: [
      'ANGULAR',
      'TYPESCRIPT',
      'SCSS',
      'NODE.JS',
      'SEO',
      'CORE WEB VITALS',
      'ACCESSIBILITY',
      'PERFORMANCE',
    ],
  },
  about: {
    label: '01 — ABOUT',
    heading: {
      lead: { text: 'I design and build websites that ', short: 'I build websites that ' },
      muted: 'load fast, rank well and',
      tail: ' turn visitors into customers.',
    },
    bio: {
      text: [
        '[Bio paragraph 1 — your background and what you love about building for the web.]',
        '[Bio paragraph 2 — how you work: clear plans, design first, honest timelines.]',
      ],
      short: '[Bio paragraph — background and how you work.]',
    },
    stats: [
      {
        value: '[X]',
        plus: true,
        label: { text: 'Years building for the web', short: 'Years on the web' },
      },
      { value: '[X]', label: { text: 'Websites and web apps shipped', short: 'Sites shipped' } },
      { value: '[9X]', label: { text: 'Average Lighthouse score' }, desktopOnly: true },
    ],
  },
  howIWork: {
    label: 'HOW I WORK',
    name: 'How I work',
    heading: 'Five steps. No surprises.',
    hint: 'LIGHTS UP AS YOU SCROLL',
    fallback: '5 STEPS',
  },
  steps: [
    {
      n: '01',
      name: 'Plan',
      text: 'Goals, audience and how the site will earn.',
      short: 'goals and how the site earns',
    },
    {
      n: '02',
      name: 'Design',
      text: 'Wireframes, then a visual design you approve.',
      short: 'wireframes, then visuals',
    },
    {
      n: '03',
      name: 'Build',
      text: 'Clean Angular code, fast by default.',
      short: 'clean, fast Angular',
    },
    {
      n: '04',
      name: 'Test',
      text: 'Speed, accessibility and every screen size.',
      short: 'speed and accessibility',
    },
    {
      n: '05',
      name: 'Launch',
      text: 'Domain, analytics, search and handover.',
      short: 'live, tracked, handed over',
    },
  ],
  recruiters: {
    label: 'FOR RECRUITERS',
    heading: 'Everything you need in 10 seconds.',
    resume: 'Download resume ↓',
    copyEmail: 'Copy email',
    copied: 'Copied ✓',
    announce: 'Email copied',
  },
  facts: [
    {
      k: { text: 'LOOKING FOR' },
      v: { text: '[Frontend / Angular role]', short: '[Angular role]' },
    },
    { k: { text: 'AVAILABLE' }, v: { text: '[Immediately / 30 days]', short: '[Immediately]' } },
    { k: { text: 'LOCATION' }, v: { text: '[City] · Remote OK', short: '[City] · Remote' } },
    {
      k: { text: 'CORE STACK', short: 'STACK' },
      v: { text: 'Angular · TypeScript · SCSS', short: 'Angular · TS · SCSS' },
    },
  ],
  servicesSection: {
    label: '03 — SERVICES',
    heading: 'What I can build for you',
    includes: 'WHAT YOU GET',
    timeline: { text: 'TYPICAL TIMELINE', short: 'TIMELINE' },
    price: { text: 'STARTING FROM', short: 'FROM' },
    cta: 'Start this project',
  },
  services: [
    {
      n: '01',
      name: { text: '[Business websites]' },
      line: '[One-line outcome: a fast site that brings you enquiries.]',
      includes: ['[5–8 pages]', 'SEO setup', 'Analytics', 'Contact form', '30 days support'],
      timeline: '[2–4 weeks]',
      price: '[₹ XX,XXX]',
    },
    { n: '02', name: { text: '[Web apps]' }, line: '[Dashboards, portals and tools]' },
    {
      n: '03',
      name: { text: '[SEO-ready content sites]', short: '[SEO-ready sites]' },
      line: '[Built to rank and earn]',
    },
    { n: '04', name: { text: '[Landing pages]' }, line: '[One page, one goal, fast]' },
  ],
  skills: [
    {
      name: { text: 'Frontend' },
      items: ['Angular', 'TypeScript', 'Signals/RxJS', 'SCSS', 'HTML/CSS'],
      short: ['Angular', 'TypeScript', 'Signals', 'SCSS'],
    },
    {
      name: { text: 'Backend' },
      items: ['Node.js', 'REST APIs', 'Firebase'],
      short: ['Node.js', 'REST APIs', 'Firebase'],
    },
    {
      name: { text: 'SEO & Performance' },
      items: ['Core Web Vitals', 'Schema', 'Lighthouse', 'Analytics'],
      short: ['Core Web Vitals', 'Schema', 'Lighthouse'],
    },
    {
      name: { text: 'Tools & DevOps', short: 'Tools' },
      items: ['Git', 'Docker', 'Cloudflare', 'Vercel', 'Figma'],
      short: ['Git', 'Docker', 'Cloudflare', 'Figma'],
    },
  ],
  kindWords: { label: '04 — KIND WORDS', heading: 'What clients say' },
  // Hidden until real (rule 6). Tests swap this module for tests/fixtures/content/testimonials.ts.
  testimonials: TESTIMONIALS,
  logos: LOGOS,
  now: { building: '[X]', learning: '[Y]', reading: '[Z]' },
  footer: { builtWith: 'Built with Angular', commandHint: 'anywhere', backToTop: 'Back to top ↑' },
  mobileMenu: { contactLine: 'GitHub · LinkedIn · Email', themeLabel: 'Theme' },
};
