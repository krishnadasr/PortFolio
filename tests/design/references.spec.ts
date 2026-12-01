import { expect, test } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const html = 'design/reference/html';
const png = 'design/reference/png';

test.beforeEach(({}, info) => test.skip(info.project.name !== 'design-1440', 'runs once'));

test('every board rendered to HTML and PNG, no template left', () => {
  const manifest = JSON.parse(readFileSync(join(html, 'manifest.json'), 'utf8')) as { file: string }[];
  expect(manifest).toHaveLength(12);
  for (const { file } of manifest) {
    const page = readFileSync(join(html, file), 'utf8');
    expect(page, file).not.toMatch(/\{\{|<sc-|<dc-import/);
    expect(existsSync(join(png, file.replace(/\.html$/, '.png'))), `${file} full PNG`).toBe(true);
  }
  const sections = readdirSync(png).filter((f) => f.split('.').length > 2 && f.endsWith('.png'));
  for (const s of ['Home.dark.header', 'Home.dark.hero', 'Home.dark.footer', 'HomeMobile.light.hero'])
    expect(sections).toContain(`${s}.png`);
});
