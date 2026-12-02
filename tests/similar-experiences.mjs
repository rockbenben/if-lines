import { strict as assert } from 'node:assert';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { experienceApi } from '../server/similar-experiences/api.mjs';
import { createZhihuSearch } from '../shared/zhihu-search.mjs';

const skill = readFileSync(new URL('../server/skills/similar-experiences/SKILL.md', import.meta.url), 'utf8');

function skillInput(options) {
  const prompt = JSON.parse(options.body).messages[0].content;
  return JSON.parse(prompt.split('以下是待处理的 JSON 数据。\n')[1].split('\n\n严格按上面的格式')[0]);
}

function modelResponse(output) {
  return Response.json({ choices: [{ message: { content: JSON.stringify(output) } }] });
}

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
      assert.match(prompt, /每个来源的 excerpts/);
      assert.equal(prompt.includes('长摘要的末尾。'), false);
      assert.equal(prompt.includes('"id":"source-02"'), false);
      assert.equal(prompt.includes(record.Url), false);
      const content = JSON.stringify({ experiences: [
        { id: "source-01", situation: [0, 0], action: [2, 2] },
        { id: "source-02", situation: [1, 1], action: [2, 2] },
        { id: "source-01", url: 'https://other.example/', situation: [1, 1],
          action: [2, 2], outcome: [900, 900] },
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
      situation: '母亲出院后仍需要有人在家照料。',
      action: '我改乘周五晚上的火车回家，周一早上再回公司。', outcome: null,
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

test('uses the article byline when available and sends unsigned articles for extraction too', async t => {
  const examples = [
    { Title: '辞工返乡照料家人', Url: 'https://county.gov.cn/1', AuthorName: '',
      ContentText: '母亲骨折出院后还无法独自活动，需要别人帮忙洗漱和进食。他辞去外地的仓库工作，从省城回乡专职照料母亲的起居。老人的精神状态日渐好转。（周小芳、张小明）',
      byline: '周小芳、张小明', range: [1, 1] },
    { Title: '在家照顾失能父母', Url: 'https://news.example/2', AuthorName: '',
      ContentText: '本报记者张小明摄 齐鲁晚报记者陈小文 父母双双失能，家里雇不起护工。他辞去工厂的工作回家照料父母。此后全家靠父母的退休金生活。',
      byline: '陈小文', range: [1, 1] },
    { Title: '周末坐火车返家', Url: 'https://news.example/3', AuthorName: '发布于山东',
      ContentText: '记者了解到，老人出院后还需家人照料。她每周五下班后坐火车回家。后来她的弟弟开始和她轮班。',
      byline: '', range: [1, 1] },
  ];
  const { post } = await start(t, experienceApi({
    secret: 'test-secret',
    fetcher: async (url, options) => {
      if (url.pathname.endsWith('/zhihu_search')) {
        const { ContentText } = examples[0];
        return Response.json({ Code: 0, Data: { Items: [{
          AuthorName: '知乎用户123', Title: '转载报道', Url: 'https://zhuanlan.zhihu.com/p/1',
          ContentText: ContentText.replace('（周小芳、张小明）', ''),
        }] } });
      }
      if (url.pathname.endsWith('/global_search')) return Response.json({ Code: 0, Data: { Items: examples } });
      const input = skillInput(options);
      if (input.candidates) return modelResponse({ confirmed: input.candidates.map(({ id }) => id) });
      if (!input.sources) return modelResponse({ zhihu: '照顾父母', web: '照护 采访' });
      assert.deepEqual(input.sources.map(({ author }) => author), examples.map(({ byline }) => byline));
      const experiences = input.sources.map(({ id }, index) => {
        const range = examples[index].range;
        const last = range[1];
        return { id, situation: range, action: [last + 1, last + 1], outcome: [last + 2, last + 2] };
      });
      return modelResponse({ experiences });
    },
  }));
  const response = await post({ situation });
  assert.equal(response.status, 200);
  const { experiences } = await response.json();
  assert.deepEqual(experiences.map(({ url }) => url), examples.map(({ Url }) => Url));
  assert.deepEqual(experiences.map(({ author, url }) => [author, url]), examples.map(({ byline, Url }) => [byline, Url]));
  assert.equal(experiences[0].outcome, '老人的精神状态日渐好转。');
  assert.equal(experiences[1].action, '他辞去工厂的工作回家照料父母。');
  assert.equal(experiences[2].outcome, '后来她的弟弟开始和她轮班。');
});

test('hides hypothetical, unconfirmed, and unavailable follow-ups while retaining actions', async () => {
  const action = '周五下班后，她回家接替父亲照料母亲。';
  const worry = '家里的存款见底了，我爸的药断了，那时候你怎么办。';
  const plan = '下个月起，弟弟和她每隔一周轮班。';
  const happened = '从上个月起，妹妹已经开始和她轮流照顾父母。';
  const items = [worry, plan, happened].map((outcome, index) => ({
    Title: '在职照料家人 ' + index, AuthorName: '受访者 ' + index, Url: 'https://news.example/' + index,
    ContentText: '母亲出院后还需家人照料。' + action + outcome + '此事见于访谈中对照护分工的描述。',
  }));
  let verifierUnavailable = false;
  let checks = 0;
  const client = createZhihuSearch({
    secret: 'test-secret',
    skill,
    fetcher: async (url, options) => {
      if (url.pathname.endsWith('/zhihu_search')) return Response.json({ Code: 0, Data: { Items: [] } });
      if (url.pathname.endsWith('/global_search')) return Response.json({ Code: 0, Data: { Items: items } });
      const input = skillInput(options);
      if (input.sources) {
        return modelResponse({ sources: input.sources.map(({ id }) => ({
          id, situation: 1, action: [2, 2], outcome: 3,
        })) });
      }
      if (input.candidates) {
        checks++;
        assert.deepEqual(input.candidates.map(({ outcome }) => outcome), [plan, happened]);
        assert.equal(input.candidates[1].context, action + happened + '此事见于访谈中对照护分工的描述。');
        if (verifierUnavailable) return Response.json({}, { status: 429 });
        return modelResponse({ confirmed: ['source-01', 'source-03'] });
      }
      return modelResponse({ zhihu: '照顾父母', web: '照护 采访' });
    },
  });
  const stages = [];
  const search = () => client.searchPublicExperiences(situation, AbortSignal.timeout(5000), {
    onStage: stage => stages.push(stage),
  });
  const first = await search();
  assert.deepEqual(stages, ['queries', 'sources', 'experiences', 'outcomes']);
  assert.deepEqual(first.experiences.map(({ outcome }) => outcome), [null, null, happened]);
  assert.deepEqual(first.experiences.map(({ action }) => action), [action, action, action]);
  assert.equal(first.sources.length, 3);

  const keywordStages = [];
  const keywordResult = await client.searchPublicExperiences('   照护   ', AbortSignal.timeout(5000), {
    onStage: stage => keywordStages.push(stage),
  });
  assert.deepEqual(keywordStages, ['sources']);
  assert.equal(keywordResult.experiences.length, 0);
  assert.equal(keywordResult.sources.length, 3);

  verifierUnavailable = true;
  const second = await search();
  assert.deepEqual(second.experiences.map(({ outcome }) => outcome), [null, null, null]);
  assert.equal(second.sources.length, 3);
  assert.equal(checks, 2);
});
