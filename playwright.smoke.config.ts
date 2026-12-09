import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// Smoke run for `npm run check:fast` (CLAUDE.md §9.0): production build only, desktop-1440 and
// mobile-390, dark theme (the fixture default). The full matrix stays in playwright.config.ts.
const servers = [base.webServer ?? []].flat();

export default defineConfig({
  ...base,
  testDir: 'tests/smoke',
  webServer: servers.slice(0, 1),
  projects: (base.projects ?? []).filter(
    (p) => p.name === 'desktop-1440' || p.name === 'mobile-390',
  ),
});
