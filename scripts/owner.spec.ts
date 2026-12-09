import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isPlaceholder, ownerModule, parseOwner, roleParts } from './owner';

// A frozen copy of the Week 4 placeholder owner.yml and the PROFILE/SITE values it must reproduce.
const yml = readFileSync('tests/fixtures/content/owner.placeholder.yml', 'utf8');
const snap = JSON.parse(readFileSync('tests/fixtures/content/profile-snapshot.json', 'utf8'));
const need = <T>(v: T | undefined): T => {
  if (v === undefined) throw new Error('expected a value');
  return v;
};
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe('owner.yml', () => {
  it('the placeholder file reproduces the Week 4 SITE and profile values (no visual change)', () => {
    const { owner, errors } = parseOwner(yml);
    expect(errors).toEqual([]);
    const o = plain(need(owner).profile);
    const P = snap.PROFILE;
    expect(plain(need(owner).site)).toEqual(snap.SITE);
    expect(o.nameLines).toEqual(P.nameLines);
    expect(o.monogram).toEqual(P.monogram);
    expect(o.availability).toEqual(P.availability);
    expect(o.roleLine).toEqual(P.roleLine);
    expect(o.roleLineShort).toEqual(P.roleLineShort);
    expect(o.bio).toEqual(P.about.bio);
    expect(o.stats).toEqual(P.about.stats);
    expect(o.facts).toEqual(P.facts);
    expect(o.now).toEqual(P.now);
    expect(o.marqueeWords).toEqual(P.marquee.words);
    expect(o.skills).toEqual(P.skills);
    expect(o.services).toEqual(P.services);
    expect(o.budgets).toEqual(P.contact.budgets);
    expect(o.reply).toEqual({
      long: P.contact.replyLong,
      short: P.contact.replyShort,
      success: P.contact.success,
    });
    expect(o.testimonials).toEqual(P.testimonials);
    expect(o.logos).toEqual(P.logos);
  });

  it('names the field of an invalid email', () => {
    const { errors } = parseOwner(yml.replace("email: '[you@email.com]'", 'email: not-an-email'));
    expect(errors).toEqual(['owner.yml: email must be a valid email']);
  });

  it('a service without a price is valid and has no price', () => {
    const { owner, errors } = parseOwner(yml);
    expect(errors).toEqual([]);
    expect(need(owner).profile.services[1]).not.toHaveProperty('price');
  });

  it('reports missing, unknown and malformed fields with their paths', () => {
    expect(parseOwner(yml.replace("name: '[Your Name]'\n", '')).errors).toEqual([
      'owner.yml: name is required',
    ]);
    expect(parseOwner(`${yml}\nfavourite: blue\n`).errors).toEqual([
      'owner.yml: unknown field favourite',
    ]);
    expect(parseOwner(yml.replace('timezone: Asia/Kolkata', 'timezone: Mars/Base')).errors).toEqual(
      ['owner.yml: timezone must be an IANA time zone, like Asia/Kolkata'],
    );
    expect(
      parseOwner(yml.replace('domain: example.com', 'domain: https://www.example.com')).errors,
    ).toEqual(['owner.yml: domain must be a bare domain like example.com (no https://, no www.)']);
    expect(
      parseOwner(yml.replace('calLink: https://cal.com/[you]', 'calLink: cal.com/me')).errors,
    ).toEqual(['owner.yml: calLink must be an https:// URL']);
    expect(parseOwner('a: [unclosed').errors[0]).toMatch(/^owner\.yml: not valid YAML/);
  });

  it('real values replace placeholders; an empty WhatsApp hides the row', () => {
    const real = yml
      .replace("email: '[you@email.com]'", 'email: me@site.dev')
      .replace('whatsapp: https://wa.me/[number]', "whatsapp: ''")
      .replace("replyHours: '[24]'", 'replyHours: 12');
    const { owner, errors } = parseOwner(real);
    expect(errors).toEqual([]);
    expect(need(owner).site.email).toBe('me@site.dev');
    expect(need(owner).site).not.toHaveProperty('whatsappUrl');
    expect(need(owner).profile.reply.short).toBe('replies in 12 h');
  });

  it('optional providers and verification tokens', () => {
    const set = yml
      .replace("google: ''", 'google: abc123')
      .replace("videoHost: ''", 'videoHost: https://videos.example.net')
      .replace(
        "cloudflareAnalyticsToken: ''",
        'cloudflareAnalyticsToken: 0123456789abcdef0123456789abcdef',
      );
    const site = need(parseOwner(set).owner).site;
    expect(site.verification).toEqual({ google: 'abc123' });
    expect(site.videoHost).toBe('https://videos.example.net');
    expect(site.analyticsToken).toBe('0123456789abcdef0123456789abcdef');
    expect(
      parseOwner(yml.replace("cloudflareAnalyticsToken: ''", 'cloudflareAnalyticsToken: nope'))
        .errors,
    ).toEqual([
      'owner.yml: providers.cloudflareAnalyticsToken must be the 32-character token from Cloudflare Web Analytics',
    ]);
    const none = need(parseOwner(yml).owner).site;
    expect(none).not.toHaveProperty('verification');
    expect(none).not.toHaveProperty('videoHost');
  });

  it('role-line markup', () => {
    expect(roleParts('a *b*{ c} d ==e==')).toEqual([
      { text: 'a ' },
      { text: 'b', tone: 'text' },
      { text: ' c', desktopOnly: true },
      { text: ' d ' },
      { text: 'e', tone: 'acc' },
    ]);
  });

  it('placeholders and the generated module', () => {
    expect(isPlaceholder('[City]')).toBe(true);
    expect(isPlaceholder('Kochi')).toBe(false);
    const src = ownerModule(need(parseOwner(yml).owner));
    expect(src).toMatch(/^\/\/ Generated by/);
    expect(src).toContain('export const OWNER: Owner = {');
  });
});
