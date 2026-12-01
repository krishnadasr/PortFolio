import { SITE } from './site.config';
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
  marquee: [
    'ANGULAR',
    'TYPESCRIPT',
    'SCSS',
    'NODE.JS',
    'SEO',
    'CORE WEB VITALS',
    'ACCESSIBILITY',
    'PERFORMANCE',
  ],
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
  facts: [
    { k: 'LOOKING FOR', v: '[Frontend / Angular role]' },
    { k: 'AVAILABLE', v: '[Immediately / 30 days]' },
    { k: 'LOCATION', v: '[City] · Remote OK' },
    { k: 'CORE STACK', v: 'Angular · TypeScript · SCSS' },
  ],
  services: [
    {
      n: '01',
      name: '[Business websites]',
      line: '[One-line outcome: a fast site that brings you enquiries.]',
      includes: '[5–8 pages] · SEO setup · Analytics · Contact form · 30 days support',
      timeline: '[2–4 weeks]',
      from: '[₹ XX,XXX]',
    },
    { n: '02', name: '[Web apps]', line: '[Dashboards, portals and tools]' },
    { n: '03', name: '[SEO-ready content sites]', line: '[Built to rank and earn]' },
    { n: '04', name: '[Landing pages]', line: '[One page, one goal, fast]' },
  ],
  skills: [
    { name: 'Frontend', items: ['Angular', 'TypeScript', 'Signals/RxJS', 'SCSS', 'HTML/CSS'] },
    { name: 'Backend', items: ['Node.js', 'REST APIs', 'Firebase'] },
    { name: 'SEO & Performance', items: ['Core Web Vitals', 'Schema', 'Lighthouse', 'Analytics'] },
    { name: 'Tools & DevOps', items: ['Git', 'Docker', 'Cloudflare', 'Vercel', 'Figma'] },
  ],
  // Hidden until real (rule 6): no testimonials yet.
  testimonials: [],
  now: { building: '[X]', learning: '[Y]', reading: '[Z]' },
  footer: { builtWith: 'Built with Angular', commandHint: 'anywhere', backToTop: 'Back to top ↑' },
  mobileMenu: { contactLine: 'GitHub · LinkedIn · Email', themeLabel: 'Theme' },
  bio: [
    '[Bio paragraph 1 — your background and what you love about building for the web.]',
    '[Bio paragraph 2 — how you work: clear plans, design first, honest timelines.]',
  ],
};
