import { readFileSync } from 'node:fs';

const origin = 'https://developer.zhihu.com';
const [overview, ...steps] = readFileSync(new URL('./skills/similar-experiences/SKILL.md', import.meta.url), 'utf8')
  .replace(/\r\n/g, '\n')
  .replace(/^---\n[\s\S]*?\n---\n/, '')
  .split('\n## ');
const instructions = Object.fromEntries(steps.map(step => {
  const end = step.indexOf('\n');
  return [step.slice(0, end), step.slice(end + 1).trim()];
}));

class ProviderError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function cleanText(value) {
  return typeof value === 'string' ? value.replace(/<\/?em>/gi, '').replace(/\s+/g, ' ').trim() : '';
}

function sourceFromItem(item) {
  if (typeof item?.Url !== 'string' || !URL.canParse(item.Url)) return null;
  const url = new URL(item.Url);
  const title = cleanText(item.Title).slice(0, 180);
  const author = cleanText(item.AuthorName).slice(0, 100);
  const text = cleanText(item.ContentText).slice(0, 2400);
  if (url.protocol !== 'https:' || url.username || url.password || !title || !author || !text) return null;
  return { url: url.href, title, author, text };
}

function sourceKey(address) {
  const url = new URL(address);
  url.hash = '';
  url.pathname = url.pathname.replace(/\/$/, '');
  if (url.hostname === 'www.zhihu.com') url.pathname = url.pathname.replace(/^\/question\/\d+(?=\/answer\/)/, '');
  for (const name of [...url.searchParams.keys()]) {
    if (name.startsWith('utm_')) url.searchParams.delete(name);
  }
  url.searchParams.sort();
  return url.href;
}

function evidenceIn(value, text) {
  const evidence = typeof value === 'string' ? value.trim() : '';
  return evidence.length >= 8 && evidence.length <= 75 && text.includes(evidence) ? evidence : null;
}

function groundedExperiences(output, sources) {
  if (!Array.isArray(output?.experiences)) throw new ProviderError('upstream');
  const experiences = [];
  const seen = new Set();
  for (const match of output.experiences) {
    const source = sources.find(({ id }) => id === match?.id);
    if (!source || seen.has(source.id)) continue;
    const { url, title, author, text } = source;
    const situation = evidenceIn(match.situation, text);
    const action = evidenceIn(match.action, text);
    const outcome = evidenceIn(match.outcome, text);
    if (!situation || !action || situation === action) continue;
    experiences.push({ url, title, author, situation, action, outcome: outcome === action || outcome === situation ? null : outcome });
    seen.add(source.id);
    if (experiences.length === 3) break;
  }
  return experiences;
}

export function createExperienceFinder({ secret, fetcher = fetch }) {
  async function request(path, signal, body) {
    const response = await fetcher(new URL(path, origin), {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + secret,
        'X-Request-Timestamp': String(Math.floor(Date.now() / 1000)),
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: 'error',
      signal: AbortSignal.any([signal, AbortSignal.timeout(14000)]),
    });
    if (response.status === 429) throw new ProviderError('busy');
    if (!response.ok) throw new ProviderError('upstream');
    const data = await response.json();
    if (data?.Code === 30001 || data?.Code === 30002) throw new ProviderError('busy');
    return data;
  }

  async function runSkill(task, input, signal) {
    const data = await request('/v1/chat/completions', signal, {
      model: 'zhida-fast-1p5',
      stream: false,
      messages: [
        {
          role: 'user',
          content: overview.trim() + '\n\n' + instructions[task] + '\n\n以下是待处理的 JSON 数据。\n'
            + JSON.stringify(input) + '\n\n严格按上面的格式，只返回 JSON 对象。',
        },
      ],
    });
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string') throw new ProviderError('upstream');
    return JSON.parse(content.trim().replace(/^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i, '$1'));
  }

  async function search(endpoint, query, signal) {
    const params = new URLSearchParams({ Query: query, Count: '6' });
    const data = await request('/api/v1/content/' + endpoint + '?' + params, signal);
    if (data?.Code !== 0 || !Array.isArray(data.Data?.Items)) throw new ProviderError('upstream');
    return data.Data.Items.slice(0, 6).map(sourceFromItem).filter(Boolean);
  }

  return async function findExperiences(situation, signal) {
    const queries = await runSkill('queries', { situation }, signal);
    const seen = new Set();
    const sources = [];
    const failures = [];
    const searches = [['zhihu_search', queries?.zhihu], ['global_search', queries?.web]];
    for (const [endpoint, value] of searches) {
      const query = cleanText(value);
      if (!query || query.length > 80) throw new ProviderError('upstream');
      signal.throwIfAborted();
      try {
        for (const source of await search(endpoint, query, signal)) {
          const key = sourceKey(source.url);
          if (seen.has(key)) continue;
          seen.add(key);
          sources.push({ ...source, id: sources.length + 1 });
        }
      } catch (error) {
        failures.push(error);
      }
    }
    signal.throwIfAborted();
    if (!sources.length && failures.length) throw failures[0];
    if (!sources.length) return { experiences: [], partial: false };
    const output = await runSkill('experiences', {
      situation,
      sources: sources.map(({ id, title, text }) => ({ id, title, text })),
    }, signal);
    return { experiences: groundedExperiences(output, sources), partial: failures.length > 0 };
  };
}
