// Runs Lighthouse CI (mobile preset) with Playwright's Chromium so no system Chrome is needed.
//   node scripts/lhci.mjs          → the gate (CI, ubuntu-latest): 5 runs, median, exits non-zero on any failed assertion.
//   node scripts/lhci.mjs --local  → informative only: 3 runs, prints medians with Lighthouse's benchmarkIndex
//                                     for the machine, and never fails (local TBT swings 2–4× with machine load).
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { chromium } from '@playwright/test';

const local = process.argv.includes('--local');
const runs = local ? 3 : 5;
const extra = process.argv.slice(2).filter((a) => a !== '--local');
process.env.CHROME_PATH ??= chromium.executablePath();

const lhci = (cmd, ...args) =>
  spawnSync('npx', ['lhci', cmd, ...args], { stdio: 'inherit', shell: true, env: process.env })
    .status ?? 1;

let status = lhci('collect', `--numberOfRuns=${runs}`, ...extra);
if (status === 0) status = lhci('assert');
lhci('upload');

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const lhrs = readdirSync('.lighthouseci')
  .filter((f) => /^lhr-.*\.json$/.test(f))
  .map((f) => JSON.parse(readFileSync(`.lighthouseci/${f}`, 'utf8')));
const byUrl = Map.groupBy(lhrs, (l) => l.requestedUrl);
const rows = [...byUrl].map(([url, ls]) => ({
  url: new URL(url).pathname,
  perf: median(ls.map((l) => l.categories.performance.score * 100)),
  a11y: median(ls.map((l) => l.categories.accessibility.score * 100)),
  bp: median(ls.map((l) => l.categories['best-practices'].score * 100)),
  seo: median(ls.map((l) => l.categories.seo.score * 100)),
  lcp: Math.round(median(ls.map((l) => l.audits['largest-contentful-paint'].numericValue))),
  cls: +median(ls.map((l) => l.audits['cumulative-layout-shift'].numericValue)).toFixed(3),
  tbt: Math.round(median(ls.map((l) => l.audits['total-blocking-time'].numericValue))),
  benchmarkIndex: Math.round(median(ls.map((l) => l.environment.benchmarkIndex))),
}));
const machine = `${process.env.GITHUB_ACTIONS ? 'CI ' + (process.env.RUNNER_OS ?? '') : 'local'} · ${cpus()[0]?.model ?? '?'} ×${cpus().length}`;
console.log(`\nLighthouse medians (${runs} runs) on ${machine}`);
console.table(rows);
writeFileSync('.lighthouseci/summary.json', JSON.stringify({ machine, runs, rows }, null, 2));

if (local) {
  if (status !== 0)
    console.warn(
      '\nlhci:local: assertions failed above. Informative only; CI on ubuntu-latest is the gate.',
    );
  process.exit(0);
}
process.exit(status);
