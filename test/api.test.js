import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { generatePuzzles } from '../src/generate.js';
 
const { initial: INITIAL, solution: SOLUTION } = generatePuzzles(1, 1)[0];
const REWARD = { mime: 'image/png', data: 'AAAA' };
 
const setAt = (str, index, ch) => str.slice(0, index) + ch + str.slice(index + 1);
const otherDigit = (c) => (c === '1' ? '2' : '1');
const BLANK = [...INITIAL].findIndex((c) => c === '0');
const GIVEN = [...INITIAL].findIndex((c) => c !== '0');
 
/** id=1 の問題だけを持つ DB のスタブ。発行された SQL を記録する */
function makePool() {
  const queries = [];
  return {
    queries,
    async query(sql, params) {
      queries.push(sql);
      return { rows: params[0] === 1 ? [{ initial: INITIAL }] : [] };
    },
  };
}
 
async function start(pool) {
  const server = createApp({ pool, reward: REWARD }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
 
const post = (base, id, body, headers = { 'content-type': 'application/json' }) =>
  fetch(`${base}/api/puzzles/${id}/answer`, {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
 
describe('API', () => {
  const pool = makePool();
  let srv;
  before(async () => {
    srv = await start(pool);
  });
  after(() => srv.close());
 
  describe('GET /api/puzzles/:id', () => {
    test('initial だけを返す（solution も reward も含まない）', async () => {
      const res = await fetch(`${srv.base}/api/puzzles/1`);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { id: 1, initial: INITIAL });
    });
 
    test('存在しない id は 404', async () => {
      const res = await fetch(`${srv.base}/api/puzzles/2`);
      assert.equal(res.status, 404);
    });
 
    for (const id of ['abc', '0', '-1', '1.5', '99999999999']) {
      test(`不正な id（${id}）は 400`, async () => {
        const res = await fetch(`${srv.base}/api/puzzles/${id}`);
        assert.equal(res.status, 400);
        assert.deepEqual(await res.json(), { error: 'invalid_id' });
      });
    }
  });
 
  describe('POST /api/puzzles/:id/answer', () => {
    test('正解なら correct: true と報酬画像を返す', async () => {
      const res = await post(srv.base, 1, { answer: SOLUTION });
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { correct: true, reward: REWARD });
    });
 
    test('ルール違反は 200 で correct: false（報酬なし、理由も返さない）', async () => {
      const bad = setAt(SOLUTION, BLANK, otherDigit(SOLUTION[BLANK]));
      const res = await post(srv.base, 1, { answer: bad });
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { correct: false });
    });
 
    test('初期開示マスの改変も correct: false', async () => {
      const bad = setAt(SOLUTION, GIVEN, otherDigit(SOLUTION[GIVEN]));
      const res = await post(srv.base, 1, { answer: bad });
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { correct: false });
    });
 
    test('存在しない問題は 404', async () => {
      const res = await post(srv.base, 2, { answer: SOLUTION });
      assert.equal(res.status, 404);
    });
 
    const badBodies = {
      '81文字未満': { answer: SOLUTION.slice(0, 80) },
      '数値': { answer: 123456789 },
      'answer がない': {},
      '空きマス(0)を含む': { answer: setAt(SOLUTION, 0, '0') },
    };
    for (const [name, body] of Object.entries(badBodies)) {
      test(`形式不正（${name}）は 400 invalid_format`, async () => {
        const res = await post(srv.base, 1, body);
        assert.equal(res.status, 400);
        assert.deepEqual(await res.json(), { error: 'invalid_format' });
      });
    }
 
    test('Content-Type が JSON でない場合も 400', async () => {
      const res = await post(srv.base, 1, SOLUTION, { 'content-type': 'text/plain' });
      assert.equal(res.status, 400);
    });
 
    test('壊れた JSON は 400 invalid_json', async () => {
      const res = await post(srv.base, 1, '{bad json');
      assert.equal(res.status, 400);
      assert.deepEqual(await res.json(), { error: 'invalid_json' });
    });
 
    test('大きすぎる本文は 413', async () => {
      const res = await post(srv.base, 1, { answer: 'x'.repeat(5000) });
      assert.equal(res.status, 413);
    });
  });
 
  describe('静的ファイル', () => {
    test('/ は HTML を返す', async () => {
      const res = await fetch(`${srv.base}/`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type'), /text\/html/);
    });
 
    test('報酬画像は public/ の外にあり、静的配信されない', async () => {
      for (const path of ['/assets/rewards/clear.png', '/rewards/clear.png', '/clear.png']) {
        const res = await fetch(`${srv.base}${path}`);
        assert.equal(res.status, 404, path);
      }
    });
  });
 
  test('API は solution 列を一度も読まない', () => {
    assert.ok(pool.queries.length > 0);
    for (const sql of pool.queries) {
      assert.ok(!/solution/i.test(sql), `solution を参照している: ${sql}`);
    }
  });
 
  test('未定義の /api パスは JSON の 404', async () => {
    const res = await fetch(`${srv.base}/api/unknown`);
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { error: 'not_found' });
  });
});
 
describe('DB 障害時', () => {
  test('500 を返し、内部のエラー内容はクライアントに漏らさない', async (t) => {
    t.mock.method(console, 'error', () => {});
    const failing = {
      query: async () => {
        throw new Error('secret detail');
      },
    };
    const srv = await start(failing);
    try {
      const res = await fetch(`${srv.base}/api/puzzles/1`);
      assert.equal(res.status, 500);
      const text = await res.text();
      assert.deepEqual(JSON.parse(text), { error: 'internal_error' });
      assert.ok(!text.includes('secret'));
    } finally {
      srv.close();
    }
  });
});
 
