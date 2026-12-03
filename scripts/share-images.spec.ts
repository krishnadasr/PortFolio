import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { loadProjects } from './projects';
import { OG, projectCard, renderCard, routeCards } from './share-images';

const [p] = (await loadProjects('content/projects')).projects;
if (!p) throw new Error('no placeholder project');

describe('share images', () => {
  it('shows proof badges only for measured metrics (rule 6)', () => {
    expect(projectCard({ ...p, metrics: {} }).badges).toEqual([]);
    expect(projectCard({ ...p, metrics: { lighthouse: 100, lcp: '0.9s' } }).badges).toEqual([
      { text: 'LIGHTHOUSE 100', acc: true },
      { text: 'LCP 0.9s', acc: false },
    ]);
  });

  it('has a card for every static route and each project', () => {
    expect(Object.keys(routeCards([p]))).toEqual([
      '/',
      '/work',
      '/privacy',
      '/404',
      `/work/${p.slug}`,
    ]);
  });

  it('renders a 1200×630 PNG', async () => {
    const { png } = await renderCard(projectCard(p));
    const img = PNG.sync.read(png);
    expect([img.width, img.height]).toEqual([OG.width, OG.height]);
  }, 30000);
});
