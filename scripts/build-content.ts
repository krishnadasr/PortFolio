// Week 1 stub: projects/notes pipeline (Markdown → src/generated/*.json) arrives in Week 3/4.
import { mkdirSync, writeFileSync } from 'node:fs';

mkdirSync('src/generated', { recursive: true });
writeFileSync('src/generated/projects.json', '[]\n');
writeFileSync('src/generated/notes.json', '[]\n');
console.log('content: stub (no projects or notes yet)');
