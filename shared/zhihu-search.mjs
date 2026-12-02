import { createZhihuRequest, ZhihuProviderError as ProviderError } from './zhihu-open-platform.mjs';

function cleanText(value) {
  return typeof value === 'string' ? value.replace(/<\/?em>/gi, '').replace(/\s+/g, ' ').trim() : '';
}

export function preparePublicSearchQuery(input) {
  const query = cleanText(input);
  return { query, describeSituation: query.length >= 8 };
}

function summaryByline(text, hostname) {
  const opening = text.slice(0, 260);
  const bylines = opening.matchAll(/(?:^|[\s。])(?:(?:作者|记者|通讯员)\s*[:：]|[\p{Script=Han}]{1,10}报记者)\s*([\p{Script=Han}]{2,4})(?=$|[\s，,。；;])/gu);
  for (const [, byline] of bylines) {
    if (!byline.endsWith('摄')) return byline;
  }

  // Some government reports sign off with names in parentheses at the end of the body.
  if (hostname.endsWith('.gov.cn')) {
    return text.match(/[。！？]\s*[（(]([\p{Script=Han}]{2,4}(?:、[\p{Script=Han}]{2,4}){1,3})[）)]$/u)?.[1] ?? '';
  }
  return '';
}

function sourceFromItem(item) {
  if (typeof item?.Url !== 'string' || !URL.canParse(item.Url)) return null;
  const url = new URL(item.Url);
  const title = cleanText(item.Title).slice(0, 180);
  const text = cleanText(item.ContentText);
  if (url.protocol !== 'https:' || url.username || url.password || !title || !text) return null;
  const providerAuthor = cleanText(item.AuthorName);
  const author = providerAuthor && !/^发布于\s*\S+$/.test(providerAuthor)
    ? providerAuthor.slice(0, 100) : summaryByline(text, url.hostname);
  const highlights = [...new Set(Array.from(item.ContentText.matchAll(/<em>([^<>]+)<\/em>/gi),
    match => cleanText(match[1])).filter(Boolean))];
  return { url: url.href, title, author, text, highlights };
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

function numberedExcerpts(text) {
  const sentences = text.slice(0, 2400).match(/[^。！？!?；;]*[。！？!?；;]+[”’」』】）"']*|[^。！？!?；;]+$/g) ?? [];
  return sentences.map((text, index) => ({ index: index + 1, text }));
}

function articleSentences(excerpts) {
  return new Set(excerpts.map(({ text }) => text.normalize('NFKC').replace(/[\s\p{P}]/gu, ''))
    .filter(text => text.length >= 24));
}

function attributed(source) {
  return !!source.author && !source.author.startsWith('知乎用户');
}

function evidenceIn(selection, excerpts) {
  const range = Number.isInteger(selection) ? [selection, selection] : selection;
  if (!Array.isArray(range) || range.length !== 2) return null;
  const [first, last] = range;
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || last < first
      || last > excerpts.length || last - first > 2) return null;
  const text = excerpts.slice(first - 1, last).map(({ text }) => text).join('').trim();
  return text.length >= 8 && text.length <= 180 ? { text, first, last } : null;
}

function proposedOutcome(selection, excerpts, situation, action) {
  const outcome = evidenceIn(selection, excerpts);
  if (!outcome) return null;
  const { text, first, last } = outcome;
  if (text === situation || text === action
      || /[？?]|如果|假如|假设|假若|要是|倘若|万一|一旦|会不会|怎么办|恐怕|说不定|担心|担忧|预计|打算/u.test(text)) return null;
  const context = excerpts.slice(Math.max(0, first - 2), last + 1).map(({ text }) => text).join('').trim();
  return { text, context };
}

function groundedExperiences(output, sources) {
  // Zhida may reuse the input's list name. Every item still needs valid evidence indices.
  const matches = output?.experiences ?? output?.sources;
  if (!Array.isArray(matches)) throw new ProviderError('upstream');
  const experiences = [];
  const seen = new Set();
  for (const match of matches) {
    const source = sources.find(({ id }) => id === match?.id);
    if (!source || seen.has(source.id)) continue;
    const { excerpts, source: { url, title, author } } = source;
    const situation = evidenceIn(match.situation, excerpts)?.text;
    const action = evidenceIn(match.action, excerpts)?.text;
    if (!situation || !action || situation === action) continue;
    const outcome = proposedOutcome(match.outcome, excerpts, situation, action);
    experiences.push({ id: source.id, url, title, author, situation, action, outcome });
    seen.add(source.id);
    if (experiences.length === 3) break;
  }
  return experiences;
}

export function createZhihuSearch({ secret, skill, fetcher = fetch }) {
  const request = createZhihuRequest({ secret, fetcher });

  const [overview, ...steps] = skill
    .replace(/\r\n/g, '\n')
    .replace(/^---\n[\s\S]*?\n---\n/, '')
    .split('\n## ');
  const instructions = Object.fromEntries(steps.map(step => {
    const end = step.indexOf('\n');
    return [step.slice(0, end), step.slice(end + 1).trim()];
  }));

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

  async function search(endpoint, query, signal, count = 10) {
    if (!['zhihu_search', 'global_search'].includes(endpoint)) throw new ProviderError('invalid');
    const params = new URLSearchParams({ Query: query, Count: String(count) });
    const data = await request('/api/v1/content/' + endpoint + '?' + params, signal);
    if (data?.Code !== 0 || !Array.isArray(data.Data?.Items)) throw new ProviderError('upstream');
    return data.Data.Items.slice(0, count).map(sourceFromItem).filter(Boolean);
  }

  async function experienceQueries(situation, signal) {
    const result = await runSkill('queries', { situation }, signal);
    const zhihu = cleanText(result?.zhihu);
    const web = cleanText(result?.web);
    if (!zhihu || !web || zhihu.length > 80 || web.length > 80) throw new ProviderError('upstream');
    return { zhihu, web };
  }

  async function collectSources(queries, signal) {
    const seen = new Set();
    const sources = [];
    const failures = [];
    const searches = [['zhihu_search', queries.zhihu], ['global_search', queries.web]];
    for (const [endpoint, query] of searches) {
      signal.throwIfAborted();
      try {
        for (const source of await search(endpoint, query, signal, 6)) {
          const key = sourceKey(source.url);
          if (seen.has(key)) continue;
          seen.add(key);
          const site = new URL(source.url).hostname;
          const byline = summaryByline(source.text, site);
          const excerpts = numberedExcerpts(source.text);
          const sentences = articleSentences(excerpts);
          const entry = { source, site, byline, excerpts, sentences };
          const duplicate = sources.find(entry => [...sentences].filter(text => entry.sentences.has(text)).length >= 2);
          if (duplicate) {
            if (attributed(source) && !attributed(duplicate.source)) Object.assign(duplicate, entry);
            continue;
          }
          sources.push({ ...entry, id: 'source-' + String(sources.length + 1).padStart(2, '0') });
        }
      } catch (error) {
        failures.push(error);
      }
    }
    signal.throwIfAborted();
    if (!sources.length && failures.length) throw failures[0];
    return { sources, partial: failures.length > 0 };
  }

  async function extractExperiences(situation, sources, signal, onStage) {
    if (!sources.length) return [];
    onStage?.('experiences');
    const output = await runSkill('experiences', {
      situation,
      sources: [...sources].sort((left, right) => Number(!!right.byline) - Number(!!left.byline))
        .map(({ id, site, excerpts, source: { title, author } }) => ({ id, title, site, author, excerpts })),
    }, signal);
    const grounded = groundedExperiences(output, sources);
    const candidates = grounded.flatMap(({ id, situation, action, outcome }) => outcome
      ? [{ id, situation, action, outcome: outcome.text, context: outcome.context }] : []);
    let confirmed = new Set();
    if (candidates.length) {
      onStage?.('outcomes');
      try {
        const verificationSignal = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
        const verification = await runSkill('outcomes', { candidates }, verificationSignal);
        if (Array.isArray(verification?.confirmed)) confirmed = new Set(verification.confirmed);
      } catch {
        // The action and the raw source remain useful when follow-up could not be verified.
        signal.throwIfAborted();
      }
    }
    return grounded.map(({ id, outcome, ...experience }) => ({
      ...experience, outcome: confirmed.has(id) ? outcome?.text ?? null : null,
    }));
  }

  async function findExperiences(situation, signal) {
    const queries = await experienceQueries(situation, signal);
    const { sources, partial } = await collectSources(queries, signal);
    return { experiences: await extractExperiences(situation, sources, signal), partial };
  }

  async function searchPublicExperiences(query, signal, { onStage } = {}) {
    const { query: cleaned, describeSituation } = preparePublicSearchQuery(query);
    const keyword = cleaned.slice(0, 80).trim();
    let queries = { zhihu: keyword, web: keyword };
    let summaryUnavailable = false;
    if (describeSituation) {
      onStage?.('queries');
      try {
        queries = await experienceQueries(cleaned, signal);
      } catch (error) {
        signal.throwIfAborted();
        if (error?.code === 'auth') throw error;
        summaryUnavailable = true;
      }
    }

    onStage?.('sources');
    const { sources, partial } = await collectSources(queries, signal);
    let experiences = [];
    if (describeSituation && !summaryUnavailable) {
      try {
        experiences = await extractExperiences(cleaned, sources, signal, onStage);
      } catch {
        signal.throwIfAborted();
        summaryUnavailable = true;
      }
    }
    return { experiences, sources: sources.map(({ source }) => source), partial, summaryUnavailable };
  }

  return { search, findExperiences, searchPublicExperiences };
}
