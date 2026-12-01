// Serves the prerendered build on :4300 the way Cloudflare Pages does (dir → index.html, 404.html).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { extname, join, normalize, resolve } from 'node:path';

const root = resolve(process.argv[2] ?? 'dist/portfolio/browser');
const port = Number(process.env.PORT ?? 4300);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

async function file(p) {
  try {
    const s = await stat(p);
    return s.isDirectory() ? file(join(p, 'index.html')) : p;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  const target = normalize(join(root, path));
  const found = target.startsWith(root)
    ? ((await file(target)) ?? (await file(`${target}.html`)))
    : null;
  const status = found ? 200 : 404;
  const body = await readFile(found ?? join(root, '404.html'));
  const ext = found ? extname(found) : '.html';
  const gz =
    /gzip/.test(String(req.headers['accept-encoding'] ?? '')) &&
    /\.(html|js|css|json|xml|txt|svg)$/.test(ext);
  res.writeHead(status, {
    ...(gz ? { 'content-encoding': 'gzip', vary: 'accept-encoding' } : {}),
    'content-type': types[ext] ?? 'application/octet-stream',
    'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  });
  res.end(gz ? gzipSync(body) : body);
}).listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
