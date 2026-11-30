import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { runResearch } from '../tools/research/zhihu.mjs';

const settings = { readSecret: () => 'test-secret' };

test('uses fixed official read-only endpoints and preserves search attribution', async () => {
  for (const [mode, endpoint] of [['zhihu', 'zhihu_search'], ['web', 'global_search']]) {
    const result = await runResearch([mode, '转专业 & 重修'], {
      ...settings,
      fetcher: async (url, request) => {
        assert.equal(url.href.split('?')[0], 'https://developer.zhihu.com/api/v1/content/' + endpoint);
        assert.equal(url.searchParams.get('Query'), '转专业 & 重修');
        assert.equal(url.searchParams.get('Count'), '10');
        assert.equal(request.method, 'GET');
        assert.equal(request.redirect, 'error');
        assert.equal(request.headers.Authorization, 'Bearer test-secret');
        assert.match(request.headers['X-Request-Timestamp'], /^\d+$/);
        return Response.json({ Code: 0, Data: { Items: [{
          Title: '转专业经历', AuthorName: '答主', Url: 'https://www.zhihu.com/answer/123', ContentText: '原始摘要',
        }] } });
      },
    });
    assert.deepEqual(result, {
      endpoint,
      evidenceStatus: '摘要待核',
      items: [{ title: '转专业经历', author: '答主', url: 'https://www.zhihu.com/answer/123', excerpt: '原始摘要' }],
      paging: null,
    });
  }
});

test('reads one page of answer summaries and returns the provider offset', async () => {
  const result = await runResearch(['answers', 'https://www.zhihu.com/question/123/?foo=bar', '--offset', '19'], {
    ...settings,
    fetcher: async (url) => {
      assert.equal(url.pathname, '/api/v1/content/question_answers');
      assert.equal(url.searchParams.get('QuestionUrl'), 'https://www.zhihu.com/question/123');
      assert.equal(url.searchParams.get('Offset'), '19');
      return Response.json({ Code: 0, Data: {
        Items: [{ Url: 'https://www.zhihu.com/answer/456', Summary: '回答片段' }],
        Paging: { IsEnd: false, NextOffset: 41 },
      } });
    },
  });
  assert.deepEqual(result.items, [{ title: null, author: null, url: 'https://www.zhihu.com/answer/456', excerpt: '回答片段' }]);
  assert.deepEqual(result.paging, { isEnd: false, nextOffset: 41 });
});

test('loads credentials only for valid requests and reports provider failures', async () => {
  const readSecret = () => assert.fail('credentials should not be read');
  assert.match(await runResearch(['--help'], { readSecret }), /research:zhihu/);
  await assert.rejects(runResearch(['answers', 'https://example.com/question/123'], { readSecret }), { name: 'Error' });
  await assert.rejects(runResearch(['zhihu', '转专业'], { readSecret: () => '' }), { code: 'missing' });
  for (const [code, error] of [[30001, 'busy'], [20001, 'auth']]) {
    await assert.rejects(runResearch(['zhihu', '转专业'], {
      ...settings,
      fetcher: async () => Response.json({ Code: code }),
    }), { code: error });
  }
});
