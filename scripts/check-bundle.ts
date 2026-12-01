// Fails if initial JS (scripts + modulepreloads of the home page) > 150 KB gzipped.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, gzipSize, initialScripts } from './lib';

const LIMIT = 150 * 1024;
const files = initialScripts(readFileSync(join(DIST, 'index.html'), 'utf8'));
let total = 0;
for (const f of files) {
  const size = gzipSize(readFileSync(join(DIST, f)));
  total += size;
  console.log(`${f.padEnd(32)} ${(size / 1024).toFixed(1)} KB gz`);
}
console.log(`initial JS: ${(total / 1024).toFixed(1)} KB gzipped (budget 150 KB)`);
if (files.length === 0 || total > LIMIT) process.exit(1);
