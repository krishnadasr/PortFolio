// Lighthouse CI server: the production build on :4300 and the fixtures build (notes) on :4301.
import { spawn } from 'node:child_process';

const serve = (args, port) =>
  spawn(process.execPath, ['scripts/serve-dist.mjs', ...args], {
    stdio: 'inherit',
    env: { ...process.env, PORT: String(port) },
  });
const children = [serve([], 4300), serve(['dist/fixtures/browser'], 4301)];
for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, () => {
    for (const c of children) c.kill();
    process.exit(0);
  });
