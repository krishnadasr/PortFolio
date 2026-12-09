// `npm run content:check [-- --strict]`: prints every placeholder left (scripts/placeholders.ts)
// and writes docs/PLACEHOLDERS.md. Default exits 0 (runs in check:fast); --strict exits 1 while
// anything blocks launch (Week 6, launch).
import { mkdirSync, writeFileSync } from 'node:fs';
import { GROUP_TITLE, collect, exitCode, report } from './placeholders';

const strict = process.argv.includes('--strict');
const findings = collect();
mkdirSync('docs', { recursive: true });
writeFileSync('docs/PLACEHOLDERS.md', report(findings));
for (const g of ['blocks', 'nice'] as const) {
  const rows = findings.filter((f) => f.group === g);
  console.log(`\n${GROUP_TITLE[g]} (${rows.length})`);
  for (const f of rows) console.log(`  ${f.file}  ${f.field}  ${f.text}`);
}
const code = exitCode(findings, strict);
console.log(
  `\ncontent:check: ${findings.filter((f) => f.group === 'blocks').length} block launch, ${findings.filter((f) => f.group === 'nice').length} nice to have → docs/PLACEHOLDERS.md${strict ? (code ? ' · --strict: FAIL' : ' · --strict: ok') : ''}`,
);
process.exit(code);
