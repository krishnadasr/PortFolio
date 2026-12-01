import { PROFILE } from './profile';
import { SITE } from './site.config';

describe('content model', () => {
  it('has a single source for the brand name and domain (SITE)', () => {
    expect(PROFILE.name).toBe(SITE.name);
    const json = JSON.stringify(PROFILE);
    expect(json).not.toContain(SITE.domain);
    expect(json).not.toMatch(/https?:\/\//);
    expect(json).not.toMatch(/\b[\w-]+\.(com|in|dev|io|net|org)\b/);
  });

  it('keeps the role line parts as drawn on the boards', () => {
    expect(PROFILE.roleLine).toEqual([
      { text: 'Web developer building ' },
      { text: 'fast, revenue-ready websites', tone: 'text' },
      { text: ' and web apps', desktopOnly: true },
      { text: ' that ' },
      { text: 'earn.', tone: 'acc' },
    ]);
    const join = (parts: { text: string; desktopOnly?: boolean }[], desktop: boolean) =>
      parts
        .filter((p) => desktop || !p.desktopOnly)
        .map((p) => p.text)
        .join('');
    expect(join(PROFILE.roleLine, true)).toBe(
      'Web developer building fast, revenue-ready websites and web apps that earn.',
    );
    expect(join(PROFILE.roleLine, false)).toBe(
      'Web developer building fast, revenue-ready websites that earn.',
    );
    expect(join(PROFILE.roleLineShort, false)).toBe(join(PROFILE.roleLine, false));
  });

  it('carries desktop and mobile badge variants', () => {
    expect(PROFILE.availability).toEqual({
      text: 'Open to freelance projects & full-time roles',
      short: 'Open to freelance & full-time',
    });
  });

  it('hides testimonials until real ones exist', () => {
    expect(PROFILE.testimonials).toEqual([]);
  });
});
