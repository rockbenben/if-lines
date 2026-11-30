import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { access, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { configuredExperienceApi } from './similar-experiences/api.mjs';

const site = fileURLToPath(new URL('../dist', import.meta.url));
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
};
await access(resolve(site, 'index.html'));
const api = configuredExperienceApi();

async function servePage(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let pathname;
  try {
    pathname = decodeURIComponent(request.url.split('?')[0]);
  } catch {
    response.writeHead(400).end();
    return;
  }
  const path = resolve(site, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!pathname.startsWith('/') || !path.startsWith(site + sep)) {
    response.writeHead(404).end();
    return;
  }
  const contentType = pathname === '/LICENSE'
    ? 'text/plain; charset=utf-8'
    : types[extname(path)];
  const info = await stat(path).catch(() => null);
  if (!info?.isFile() || !contentType) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': info.size,
    'X-Content-Type-Options': 'nosniff',
  });
  if (request.method === 'HEAD') {
    response.end();
    return;
  }
  const stream = createReadStream(path);
  stream.on('error', () => response.destroy());
  response.once('close', () => stream.destroy());
  stream.pipe(response);
}

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 4173);
const server = createServer((request, response) => {
  const serve = () => servePage(request, response);
  void (api ? api(request, response, serve) : serve()).catch(() => {
    if (!response.headersSent) response.writeHead(500).end();
    else response.destroy();
  });
});
server.listen(port, host, () => console.log('Listening on port ' + server.address().port));
