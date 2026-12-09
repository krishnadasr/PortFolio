import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { ICON_PNGS, faviconSvg, icoFromPng, manifest, writeIcons } from './icons';
import { routeSources, sitemap } from './lib';

describe('icons + manifest (week-5 Task 4)', () => {
  it('writes every icon at its size, and a manifest pointing at them', async () => {
    const out = mkdtempSync(join(tmpdir(), 'pf-icons-'));
    const files = await writeIcons(out, '[Your Name]', 'YN');
    expect(files.sort()).toEqual(
      [
        'apple-touch-icon.png',
        'favicon-32.png',
        'favicon.ico',
        'favicon.svg',
        'icon-192.png',
        'icon-512.png',
        'manifest.webmanifest',
      ].sort(),
    );
    for (const p of ICON_PNGS) {
      const m = await sharp(join(out, p.file)).metadata();
      expect([m.width, m.height], p.file).toEqual([p.size, p.size]);
    }
    const ico = readFileSync(join(out, 'favicon.ico'));
    expect([ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6], ico[7]]).toEqual([1, 1, 32, 32]);
    const m = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8'));
    expect(m).toMatchObject({ name: '[Your Name]', start_url: '/', theme_color: '#0B0B0D' });
    for (const icon of m.icons) expect(files).toContain(icon.src.slice(1));
    expect(m.icons.filter((i: { purpose?: string }) => i.purpose === 'maskable')).toHaveLength(2);
  });

  it('manifest: name, short name and token colours', () => {
    expect(manifest('Ann Lee', 'AL')).toMatchObject({
      name: 'Ann Lee',
      short_name: 'Ann Lee',
      background_color: '#0B0B0D',
    });
    expect(manifest('Annabelle Montgomery', 'AM').short_name).toBe('AM');
  });

  it('the SVG favicon is paths (no font needed) with a light/dark media query', async () => {
    const svg = await faviconSvg('YN');
    expect(svg).toMatch(/^<svg/);
    expect(svg).not.toContain('<text');
    expect(svg).toContain('@media (prefers-color-scheme:light)');
    expect(svg).toContain('class="b"');
    expect(svg).toContain('class="t"');
  });

  it('ico wraps the PNG after a 22-byte header', () => {
    const png = Buffer.from([1, 2, 3]);
    const ico = icoFromPng(png, 256);
    expect(ico.length).toBe(25);
    expect([ico[6], ico[7], ico.readUInt32LE(14), ico.readUInt32LE(18)]).toEqual([0, 0, 3, 22]);
  });

  it('index.html: theme-color for both schemes, icons and the manifest', () => {
    const html = readFileSync('src/index.html', 'utf8');
    expect(html).toContain(
      '<meta name="theme-color" content="#0B0B0D" media="(prefers-color-scheme: dark)" />',
    );
    expect(html).toContain(
      '<meta name="theme-color" content="#F7F6F3" media="(prefers-color-scheme: light)" />',
    );
    for (const href of [
      '/favicon.ico',
      '/favicon.svg',
      '/apple-touch-icon.png',
      '/manifest.webmanifest',
    ])
      expect(html).toContain(`href="${href}"`);
  });
});

describe('sitemap lastmod', () => {
  it('an ISO date on each URL that has one', () => {
    const xml = sitemap('https://me.dev', ['/', '/work/a'], {
      '/': '2026-12-01',
      '/work/a': '2026-11-30',
    });
    const urls = [...xml.matchAll(/<url>(.*?)<\/url>/g)].map((m) => m[1] ?? '');
    expect(urls).toHaveLength(2);
    for (const u of urls) expect(u).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>$/);
    expect(sitemap('https://me.dev', ['/'])).not.toContain('lastmod');
  });

  it('each route maps to the content it is built from', () => {
    expect(routeSources('/work/my-shop')).toEqual(['content/projects/my-shop.md']);
    expect(routeSources('/work')).toEqual(['content/projects']);
    expect(routeSources('/notes/a-post')).toEqual(['content/notes/a-post.md']);
    expect(routeSources('/notes')).toEqual(['content/notes']);
    expect(routeSources('/')).toEqual(['content/owner.yml', 'src/content/profile.ts']);
    expect(routeSources('/privacy')).toEqual(['content/owner.yml', 'src/content/profile.ts']);
  });
});
