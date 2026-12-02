import { createExperienceFinder } from './finder.mjs';
import { readZhihuSecret } from '../zhihu-open-platform.mjs';

async function readSituation(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 4096) {
      request.resume();
      return null;
    }
    chunks.push(chunk);
  }
  try {
    const { situation } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const trimmed = typeof situation === 'string' ? situation.trim() : '';
    return trimmed.length >= 8 && trimmed.length <= 600 ? trimmed : null;
  } catch {
    return null;
  }
}

function json(response, status, data) {
  if (response.destroyed) return;
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(data));
}

export function configuredExperienceApi() {
  if (process.env.ENABLE_SIMILAR_EXPERIENCES === '1') return experienceApi();
}

export function experienceApi({ secret = readZhihuSecret(), fetcher } = {}) {
  const findExperiences = createExperienceFinder({ secret, fetcher });
  let running = 0;
  let windowStart = Date.now();
  let total = 0;
  const requests = new Map();

  return async function handleExperienceApi(request, response, next) {
    if (request.url?.split('?')[0] !== '/api/similar-experiences') return next();
    if (request.method === 'HEAD') {
      response.setHeader('Cache-Control', 'no-store');
      if (secret) response.setHeader('X-Experience-Search', 'enabled');
      response.writeHead(secret ? 204 : 503).end();
      return;
    }
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'HEAD, POST');
      return json(response, 405, { error: 'method' });
    }
    if (request.headers['sec-fetch-site'] === 'cross-site'
        || request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      return json(response, 415, { error: 'invalid' });
    }
    if (!secret) return json(response, 503, { error: 'unavailable' });

    let situation;
    try {
      situation = await readSituation(request);
    } catch {
      return json(response, 400, { error: 'invalid' });
    }
    if (!situation) return json(response, 400, { error: 'invalid' });
    if (response.destroyed) return;
    const now = Date.now();
    if (now - windowStart >= 60000) {
      windowStart = now;
      total = 0;
      requests.clear();
    }
    const address = request.socket.remoteAddress;
    const count = requests.get(address) ?? 0;
    if (running >= 4 || total >= 30 || count >= 6) {
      return json(response, 429, { error: 'busy' });
    }
    requests.set(address, count + 1);
    running += 1;
    total += 1;
    const controller = new AbortController();
    const disconnect = () => controller.abort();
    response.once('close', disconnect);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(40000)]);
      const result = await findExperiences(situation, signal);
      json(response, 200, result);
    } catch (error) {
      if (error.code === 'busy') json(response, 429, { error: 'busy' });
      else json(response, 502, { error: 'upstream' });
    } finally {
      response.removeListener('close', disconnect);
      running -= 1;
    }
  };
}
