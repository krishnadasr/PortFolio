// Prints the CSP sha256 source for each inline script of the built home page.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DIST, cspHash, inlineScripts } from './lib';

for (const body of inlineScripts(readFileSync(join(DIST, 'index.html'), 'utf8')))
  console.log(cspHash(body));
