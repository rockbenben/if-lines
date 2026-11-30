import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { createZhihuRequest, readZhihuSecret, ZhihuProviderError } from '../../server/zhihu-open-platform.mjs';

const help = `用法
  npm run research:zhihu -- zhihu "搜索词"
  npm run research:zhihu -- web "搜索词"
  npm run research:zhihu -- answers "https://www.zhihu.com/question/123" [--offset 0]

从 .zhihu-access-secret 或 ZHIHU_ACCESS_SECRET 读取你自己的 Access Secret。
每次读取一页，返回 JSON。条目仅供原文核验。`;

class UsageError extends Error {}

function parseQuery(args) {
  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: { help: { type: 'boolean' }, offset: { type: 'string' } },
    });
  } catch {
    throw new UsageError();
  }
  if (parsed.values.help || args.length === 0) return null;
  const [mode, value] = parsed.positionals;
  const input = value?.trim();
  const offset = parsed.values.offset;
  if (parsed.positionals.length !== 2 || !input) throw new UsageError();
  if (mode === 'answers') {
    if (!/^https:\/\/www\.zhihu\.com\/question\/\d+\/?(?:[?#].*)?$/.test(input)) throw new UsageError();
    if (offset !== undefined && !/^\d{1,19}$/.test(offset)) throw new UsageError();
    const questionUrl = 'https://www.zhihu.com' + new URL(input).pathname.replace(/\/$/, '');
    return {
      endpoint: 'question_answers',
      params: new URLSearchParams({ QuestionUrl: questionUrl, Limit: '20', Offset: offset ?? '0' }),
    };
  }
  if (offset !== undefined || (mode !== 'zhihu' && mode !== 'web')) throw new UsageError();
  return {
    endpoint: mode === 'zhihu' ? 'zhihu_search' : 'global_search',
    params: new URLSearchParams({ Query: input, Count: '10' }),
  };
}

export async function runResearch(args, { readSecret = readZhihuSecret, fetcher } = {}) {
  const query = parseQuery(args);
  if (!query) return help;
  const secret = readSecret();
  if (!secret) throw new ZhihuProviderError('missing');
  const request = createZhihuRequest({ secret, fetcher });
  const data = await request('/api/v1/content/' + query.endpoint + '?' + query.params);
  if (data?.Code !== 0 || !Array.isArray(data.Data?.Items)) throw new ZhihuProviderError('upstream');
  const { Items, Paging } = data.Data;
  return {
    endpoint: query.endpoint,
    evidenceStatus: '摘要待核',
    items: Items.map(item => ({
      title: item?.Title ?? null,
      author: item?.AuthorName ?? null,
      url: item?.Url ?? null,
      excerpt: item?.ContentText ?? item?.Summary ?? null,
    })),
    paging: Paging ? { isEnd: Paging.IsEnd, nextOffset: Paging.NextOffset ?? null } : null,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runResearch(process.argv.slice(2));
    console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2));
  } catch (error) {
    const messages = {
      missing: '请先配置你自己的知乎 Access Secret。',
      auth: '知乎鉴权失败，请检查本地凭证。',
      busy: '知乎接口当前受限，请检查额度或稍后再试。',
    };
    console.error(error instanceof UsageError ? help : (messages[error.code] ?? '知乎请求失败，请检查网络或稍后重试。'));
    process.exitCode = 1;
  }
}
