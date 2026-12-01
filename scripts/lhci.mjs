// Runs Lighthouse CI (mobile preset) with Playwright's Chromium so no system Chrome is needed.
import { spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

process.env.CHROME_PATH ??= chromium.executablePath();
const r = spawnSync('npx', ['lhci', 'autorun'], {
  stdio: 'inherit',
  shell: true,
  env: process.env,
});
process.exit(r.status ?? 1);
