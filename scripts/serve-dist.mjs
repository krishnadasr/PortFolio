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
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.vtt': 'text/vtt',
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
  // Pages Function stand-in: functions/api/event.ts without its EVENTS binding (POST → 204).
  if (path === '/api/event') {
    res.writeHead(
      req.method === 'POST' ? 204 : 405,
      req.method === 'POST' ? {} : { allow: 'POST' },
    );
    return req.resume().on('end', () => res.end());
  }
  const target = normalize(join(root, path));
  const found = target.startsWith(root)
    ? ((await file(target)) ?? (await file(`${target}.html`)))
    : null;
  const status = found ? 200 : 404;
  // The fixtures build has no 404.html (postbuild writes it for production only): use the prerendered
  // /404 route, so a miss such as Lighthouse's /robots.txt can't reject and kill the server.
  const notFound = (await file(join(root, '404.html'))) ?? (await file(join(root, '404')));
  const body = found || notFound ? await readFile(found ?? notFound) : 'Not found';
  const ext = found ? extname(found) : '.html';
  const gz =
    /gzip/.test(String(req.headers['accept-encoding'] ?? '')) &&
    /\.(html|js|css|json|xml|txt|svg)$/.test(ext);
  const cache = ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable';
  // Video: byte ranges like Pages (WebKit will not play an MP4 without 206 responses).
  const range = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range ?? ''));
  if (found && /\.(webm|mp4)$/.test(ext)) {
    const size = body.length;
    const start = range?.[1] ? Number(range[1]) : range?.[2] ? size - Number(range[2]) : 0;
    const end = range?.[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.writeHead(range ? 206 : 200, {
      'content-type': types[ext],
      'accept-ranges': 'bytes',
      'content-length': end - start + 1,
      ...(range ? { 'content-range': `bytes ${start}-${end}/${size}` } : {}),
      'cache-control': cache,
    });
    return res.end(body.subarray(start, end + 1));
  }
  res.writeHead(status, {
    ...(gz ? { 'content-encoding': 'gzip', vary: 'accept-encoding' } : {}),
    'content-type': types[ext] ?? 'application/octet-stream',
    'cache-control': cache,
  });
  res.end(gz ? gzipSync(body) : body);
}).listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
