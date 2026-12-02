import skill from '../server/skills/similar-experiences/SKILL.md?raw';
import { createZhihuSearch } from '../shared/zhihu-search.mjs';

const storageKey = 'if-lines:zhihu-secret';

export function readCredential(): string {
  try {
    // Discard the retired provider settings, including any saved personal AI key.
    localStorage.removeItem('if-lines:search-model');
    return localStorage.getItem(storageKey) ?? '';
  } catch {
    return '';
  }
}

export function saveCredential(secret: string) {
  if (secret) localStorage.setItem(storageKey, secret);
  else localStorage.removeItem(storageKey);
}

export function zhihuSearch(secret: string) {
  return createZhihuSearch({ secret, skill });
}
