import skill from '../server/skills/similar-experiences/SKILL.md?raw';
import { createZhihuSearch } from '../shared/zhihu-search.mjs';

export const credentialStorageKey = 'if-lines:zhihu-secret';

export function readCredential(): string {
  try {
    // Discard the retired provider settings, including any saved personal AI key.
    localStorage.removeItem('if-lines:search-model');
    return localStorage.getItem(credentialStorageKey) ?? '';
  } catch {
    return '';
  }
}

export function saveCredential(secret: string) {
  if (secret) localStorage.setItem(credentialStorageKey, secret);
  else localStorage.removeItem(credentialStorageKey);
}

export function zhihuSearch(secret: string) {
  return createZhihuSearch({ secret, skill });
}

export function sourceSite(address: string) {
  const host = new URL(address).hostname;
  return host === 'zhihu.com' || host.endsWith('.zhihu.com') ? '知乎' : host.replace(/^www\./, '');
}
