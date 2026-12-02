import { readFileSync } from 'node:fs';

export { createZhihuRequest, ZhihuProviderError } from '../shared/zhihu-open-platform.mjs';

export function readZhihuSecret() {
  const configured = process.env.ZHIHU_ACCESS_SECRET?.trim();
  if (configured) return configured;
  try {
    return readFileSync(new URL('../.zhihu-access-secret', import.meta.url), 'utf8').trim();
  } catch {
    return '';
  }
}
