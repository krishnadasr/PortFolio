import { defineConfig, devices } from '@playwright/test';

const touch = { hasTouch: true, isMobile: true };
const PORT = 4300;
/** Fixtures build (tests/helpers/fixtures.ts FIXTURES_URL). */
const FIXTURES_PORT = 4301;

/** Projects from CLAUDE.md §9. Device scale factor 1 everywhere so screenshots compare 1:1 with the boards. */
export default defineConfig({
  testDir: 'tests',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: 0,
  workers: process.env['CI'] ? 2 : 4,
  reporter: process.env['CI']
    ? [['github'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  snapshotPathTemplate:
    '{testDir}/{testFileDir}/__screenshots__/{arg}-{projectName}-{platform}{ext}',
  expect: {
    timeout: 7_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
    },
  },
  use: {
    baseURL: `http://localhost:${PORT}`,
    deviceScaleFactor: 1,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'node scripts/serve-dist.mjs',
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env['CI'],
      stdout: 'ignore',
    },
    // `npm run build:fixtures`: the site with test-only content (testimonials), for Kind words.
    {
      command: `node scripts/serve-dist.mjs dist/fixtures/browser`,
      url: `http://localhost:${FIXTURES_PORT}`,
      env: { PORT: String(FIXTURES_PORT) },
      reuseExistingServer: !process.env['CI'],
      stdout: 'ignore',
    },
  ],
  projects: [
    {
      name: 'mobile-360',
      testIgnore: /design\//,
      use: { browserName: 'chromium', viewport: { width: 360, height: 780 }, ...touch },
    },
    {
      name: 'mobile-390',
      testIgnore: /design\//,
      use: {
        ...devices['iPhone 13'],
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 1,
      },
    },
    {
      name: 'tablet-768',
      testIgnore: /design\//,
      use: { browserName: 'chromium', viewport: { width: 768, height: 1024 } },
    },
    {
      name: 'desktop-1280',
      testIgnore: /design\//,
      use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'desktop-1440',
      testIgnore: /design\//,
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'desktop-1920',
      testIgnore: /design\//,
      use: { browserName: 'chromium', viewport: { width: 1920, height: 1080 } },
    },
    {
      name: 'firefox-1440',
      testIgnore: /design\//,
      use: {
        browserName: 'firefox',
        viewport: { width: 1440, height: 900 },
        // Hundreds of localhost visits without user activation make Firefox log "classified as a
        // bounce tracker" (a harness artefact, not the site): off for tests (DECISIONS week-3 #4).
        launchOptions: { firefoxUserPrefs: { 'privacy.bounceTrackingProtection.mode': 0 } },
      },
    },
    {
      name: 'webkit-1440',
      testIgnore: /design\//,
      use: { browserName: 'webkit', viewport: { width: 1440, height: 900 } },
    },
    // Design fidelity renders the boards in Chromium, so the build is compared in Chromium at board width.
    {
      name: 'design-390',
      testMatch: /design\/.*\.spec\.ts/,
      use: { browserName: 'chromium', viewport: { width: 390, height: 844 }, ...touch },
    },
    {
      name: 'design-1440',
      testMatch: /design\/.*\.spec\.ts/,
      use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } },
    },
  ],
});
