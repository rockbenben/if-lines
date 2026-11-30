import { readFileSync } from 'node:fs';

const origin = 'https://developer.zhihu.com';

export class ZhihuProviderError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

export function readZhihuSecret() {
  const configured = process.env.ZHIHU_ACCESS_SECRET?.trim();
  if (configured) return configured;
  try {
    return readFileSync(new URL('../.zhihu-access-secret', import.meta.url), 'utf8').trim();
  } catch {
    return '';
  }
}

export function createZhihuRequest({ secret, fetcher = fetch }) {
  return async function request(path, signal, body) {
    const url = new URL(path, origin);
    if (url.origin !== origin || url.username || url.password) throw new ZhihuProviderError('upstream');
    const timeout = AbortSignal.timeout(14000);
    const response = await fetcher(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + secret,
        'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (response.status === 429) throw new ZhihuProviderError('busy');
    if (response.status === 401 || response.status === 403) throw new ZhihuProviderError('auth');
    if (!response.ok) throw new ZhihuProviderError('upstream');
    const data = await response.json();
    if (data?.Code === 30001 || data?.Code === 30002) throw new ZhihuProviderError('busy');
    if (data?.Code === 20001) throw new ZhihuProviderError('auth');
    return data;
  };
}
