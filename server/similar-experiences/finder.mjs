import { readFileSync } from 'node:fs';
import { createZhihuSearch } from '../../shared/zhihu-search.mjs';

const skill = readFileSync(new URL('../skills/similar-experiences/SKILL.md', import.meta.url), 'utf8');

export function createExperienceFinder({ secret, fetcher }) {
  return createZhihuSearch({ secret, fetcher, skill }).findExperiences;
}
