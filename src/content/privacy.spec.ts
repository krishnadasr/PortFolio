import { PROFILE } from './profile';
import { SITE } from './site.config';
import { privacySections } from './privacy';

describe('privacySections (FR-22)', () => {
  it('renders the Utility board text from SITE', () => {
    expect(privacySections(PROFILE.privacy, SITE).map((s) => s.text)).toEqual([
      '[Name, email, project type, budget, message — sent to [FORM SERVICE], used only to reply.]',
      '[Cookie-free analytics by [PROVIDER]; no personal profiles.] A few clicks (like “Hire me” or “Copy email”) are counted anonymously on this site’s own server: only the event name and the page, nothing about you.',
      SITE.email,
    ]);
  });

  it('follows the configured services', () => {
    const site = {
      email: 'hi@example.test',
      services: { form: 'FormCo', analytics: 'Cloudflare Web Analytics' },
    };
    const [form, analytics, contact] = privacySections(PROFILE.privacy, site);
    expect(form?.text).toContain('sent to FormCo,');
    expect(analytics?.text).toContain('by Cloudflare Web Analytics;');
    expect(contact?.text).toBe('hi@example.test');
    expect(form?.heading).toBe('What the contact form collects');
  });

  it('leaves unknown placeholders as written', () => {
    const copy = { ...PROFILE.privacy, sections: [{ heading: 'X', text: '{nope}' }] };
    expect(privacySections(copy, SITE)[0]?.text).toBe('{nope}');
  });
});
