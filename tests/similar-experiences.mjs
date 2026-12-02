import { strict as assert } from 'node:assert';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { experienceApi } from '../server/similar-experiences/api.mjs';

const situation = '在外地上班，家里老人最近需要人照料。';
const record = {
  Title: '两地往返照顾家人',
  AuthorName: '记录者',
  Url: 'https://www.zhihu.com/question/1/answer/2?utm_source=example',
  ContentText: '母亲出院后仍需要有人在家照料。<em>我改乘周五晚上的火车回家</em>，周一早上再回公司。后来弟弟开始轮着接班。',
};

async function start(t, api) {
  const server = createServer((req, res) => api(req, res, () => res.writeHead(404).end()));
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const endpoint = 'http://127.0.0.1:' + server.address().port + '/api/similar-experiences';
  const post = body => fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { post, probe: () => fetch(endpoint, { method: 'HEAD' }) };
}

test('accepts only source-backed evidence and keeps original author and link', async t => {
  const calls = [];
  const { post, probe } = await start(t, experienceApi({
    secret: 'test-secret',
    fetcher: async (url, options) => {
      calls.push(url.pathname);
      assert.equal(url.origin, 'https://developer.zhihu.com');
      assert.equal(options.headers.Authorization, 'Bearer test-secret');
      assert.equal(options.redirect, 'error');
      if (calls.length === 1) {
        assert.match(JSON.parse(options.body).messages[0].content, /提炼两条中文检索词/);
        return Response.json({ choices: [{ message: { content: '{"zhihu":"异地 照顾父母","web":"照护 采访"}' } }] });
      }
      if (url.pathname.endsWith('/zhihu_search')) {
        assert.equal(url.searchParams.get('Query'), '异地 照顾父母');
        const longSummary = record.ContentText + '照料记录。'.repeat(500) + '长摘要的末尾。';
        return Response.json({ Code: 0, Data: { Items: [{ ...record, ContentText: longSummary }] } });
      }
      if (url.pathname.endsWith('/global_search')) {
        assert.equal(url.searchParams.get('Query'), '照护 采访');
        return Response.json({ Code: 0, Data: { Items: [
          { ...record, Url: 'https://www.zhihu.com/answer/2?utm_source=other' },
          { ...record, Url: 'javascript:alert(1)' },
        ] } });
      }
      const prompt = JSON.parse(options.body).messages[0].content;
      assert.match(prompt, /从 sources 的 text 筛选/);
      assert.equal(prompt.includes('长摘要的末尾。'), false);
      assert.equal(prompt.includes('"id":2'), false);
      assert.equal(prompt.includes(record.Url), false);
      const content = JSON.stringify({ experiences: [
        { id: 1, situation: '没有在来源中出现的处境', action: '我改乘周五晚上的火车回家' },
        { id: 2, situation: '母亲出院后仍需要有人在家照料', action: '我改乘周五晚上的火车回家' },
        { id: 1, url: 'https://other.example/', situation: '母亲出院后仍需要有人在家照料',
          action: '我改乘周五晚上的火车回家', outcome: '模型补写的结果会被剔除' },
      ] });
      return Response.json({ choices: [{ message: { content } }] });
    },
  }));

  const available = await probe();
  assert.equal(available.status, 204);
  assert.equal(available.headers.get('x-experience-search'), 'enabled');
  assert.equal(calls.length, 0);
  assert.equal((await post({ situation: '太短' })).status, 400);
  assert.equal((await post({ situation: '长'.repeat(601) })).status, 400);
  const result = await post({ situation });
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await result.json(), {
    partial: false,
    experiences: [{
      url: record.Url, title: record.Title, author: record.AuthorName,
      situation: '母亲出院后仍需要有人在家照料',
      action: '我改乘周五晚上的火车回家', outcome: null,
    }],
  });
  assert.deepEqual(calls, ['/v1/chat/completions', '/api/v1/content/zhihu_search',
    '/api/v1/content/global_search', '/v1/chat/completions']);
});

test('reports unavailable configuration and provider limits', async t => {
  const absent = await start(t, experienceApi({ secret: '' }));
  const probe = await absent.probe();
  assert.equal(probe.status, 503);
  assert.equal(probe.headers.get('x-experience-search'), null);
  assert.equal((await absent.post({ situation })).status, 503);

  const busy = await start(t, experienceApi({
    secret: 'test-secret',
    fetcher: async () => Response.json({ Code: 30001 }),
  }));
  assert.equal((await busy.post({ situation })).status, 429);
});
