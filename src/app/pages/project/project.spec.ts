import { PROJECTS } from '@content/projects';
import { step } from './gallery.component';
import { projectJsonLd } from './project.component';
import { urlLabel } from './walkthrough.component';

describe('project page helpers', () => {
  it('step wraps both ways', () => {
    expect(step(0, 3, -1)).toBe(2);
    expect(step(2, 3, 1)).toBe(0);
    expect(step(1, 3, 1)).toBe(2);
  });

  it('urlLabel shows the host or the board placeholder', () => {
    expect(urlLabel('https://example.com/a?b')).toBe('example.com');
    expect(urlLabel(undefined)).toBe('[project-url.com]');
    expect(urlLabel('not a url')).toBe('[project-url.com]');
  });

  it('projectJsonLd is a CreativeWork; year and sameAs only when known', () => {
    const p = PROJECTS[0];
    if (!p) throw new Error('no projects');
    const ld = projectJsonLd(p) as Record<string, unknown>;
    expect(ld['@type']).toBe('CreativeWork');
    expect(ld['url']).toMatch(new RegExp(`/work/${p.slug}$`));
    expect(ld['keywords']).toBe(p.stack.join(', '));
    const dated = projectJsonLd({ ...p, year: 2025, links: {} }) as Record<string, unknown>;
    expect(dated['dateCreated']).toBe('2025');
    expect(dated).not.toHaveProperty('sameAs');
    const live = projectJsonLd({ ...p, links: { live: 'https://x.dev' } }) as Record<
      string,
      unknown
    >;
    expect(live['sameAs']).toBe('https://x.dev');
  });
});
