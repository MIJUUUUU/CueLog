import test from 'node:test';
import assert from 'node:assert/strict';

process.env.APPWRITE_FUNCTION_API_ENDPOINT = 'https://appwrite.test/v1';
process.env.APPWRITE_FUNCTION_PROJECT_ID = 'project';
process.env.CUELOG_DATABASE = 'database';
process.env.CUELOG_DECKS_TABLE = 'decks';
process.env.CUELOG_LINKS_TABLE = 'links';
process.env.CUELOG_LIVE_TABLE = 'live';
process.env.CUELOG_PDF_BUCKET = 'pdfs';

const { default: shareApi } = await import('../server/share-api/index.mjs');
const id = 'a'.repeat(32);
const deck = {
  title: '시험 발표',
  updated: '2026-12-14',
  pages: [{ id: 'p1', title: '도입', script: '공유 대본', note: '개인 메모', annotations: [{ memo: '숨김' }] }],
  sessions: [{ id: 'secret' }],
};

test('공개 링크 응답은 개인 메모와 연습 기록을 보내지 않는다', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).endsWith(`/documents/${id}`))
      return Response.json({
        data: JSON.stringify({
          deckId: 'deck',
          ownerId: 'owner',
          role: 'view',
          scope: 'slides',
          live: { pageId: 'p1', status: 'waiting', revision: 0 },
        }),
      });
    if (String(url).endsWith('/documents/deck'))
      return Response.json({ data: JSON.stringify(deck), $permissions: ['update("user:owner")'] });
    throw new Error(`unexpected ${url}`);
  };
  try {
    const response = await shareApi({
      req: { raw: new Request(`https://share.test/links/${id}`), headers: { 'x-appwrite-key': 'key' } },
    });
    const text = await response.text();
    assert.equal(response.status, 200);
    assert.equal(text.includes('개인 메모'), false);
    assert.equal(text.includes('공유 대본'), false);
    assert.equal(text.includes('sessions'), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('연습 링크는 로그인 없이 열리지 않는다', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).endsWith(`/documents/${id}`))
      return Response.json({
        data: JSON.stringify({ deckId: 'deck', ownerId: 'owner', role: 'practice', scope: 'slides' }),
      });
    throw new Error(`unexpected ${url}`);
  };
  try {
    const response = await shareApi({
      req: { raw: new Request(`https://share.test/links/${id}`), headers: { 'x-appwrite-key': 'key' } },
    });
    assert.equal(response.status, 401);
  } finally {
    globalThis.fetch = original;
  }
});

test('수정 링크에서 대본을 저장해도 개인 메모는 API 응답에 나오지 않고 위치가 갱신된다', async () => {
  const original = globalThis.fetch;
  let saved;
  const editableDeck = {
    ...deck,
    pages: [
      { ...deck.pages[0], script: '앞에 메모', annotations: [{ start: 3, end: 5, quote: '메모', memo: '비밀' }] },
    ],
  };
  globalThis.fetch = async (url, options) => {
    const path = String(url);
    if (path.endsWith('/account')) return Response.json({ $id: 'editor' });
    if (path.endsWith(`/documents/${id}`))
      return Response.json({
        data: JSON.stringify({ deckId: 'deck', ownerId: 'owner', role: 'edit', scope: 'slides_and_script' }),
      });
    if (path.endsWith('/documents/deck') && options.method === 'GET')
      return Response.json({ data: JSON.stringify(editableDeck), $permissions: ['update("user:owner")'] });
    if (path.endsWith('/documents/deck') && options.method === 'PATCH') {
      saved = JSON.parse(options.body).data.data;
      return Response.json({});
    }
    throw new Error(`unexpected ${url}`);
  };
  try {
    const response = await shareApi({
      req: {
        raw: new Request(`https://share.test/links/${id}/page`, {
          method: 'PATCH',
          headers: { authorization: 'Bearer jwt' },
          body: JSON.stringify({ pageId: 'p1', script: '새로 앞에 메모', expectedUpdated: deck.updated }),
        }),
        headers: { 'x-appwrite-key': 'key' },
      },
    });
    assert.equal(response.status, 200);
    const page = JSON.parse(saved).pages[0];
    assert.equal(page.script, '새로 앞에 메모');
    assert.deepEqual(page.annotations[0], { start: 6, end: 8, quote: '메모', memo: '비밀' });
    assert.equal((await response.text()).includes('비밀'), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('실전 페이지 변경은 별도의 공개 상태 행에만 전파한다', async () => {
  const original = globalThis.fetch;
  const liveId = 'b'.repeat(32);
  const link = {
    deckId: 'deck',
    ownerId: 'owner',
    role: 'view',
    scope: 'slides',
    liveChannelId: liveId,
    live: { pageId: 'p1', status: 'waiting', revision: 0 },
  };
  const updates = [];
  globalThis.fetch = async (url, options) => {
    const path = String(url);
    if (path.endsWith('/account')) return Response.json({ $id: 'owner' });
    if (path.endsWith('/documents/deck'))
      return Response.json({ data: JSON.stringify(deck), $permissions: ['update("user:owner")'] });
    if (path.includes('/collections/links/documents?'))
      return Response.json({ documents: [{ $id: id, data: JSON.stringify(link) }] });
    if (path.endsWith(`/collections/links/documents/${id}`) && options.method === 'PATCH') {
      updates.push({ kind: 'private', body: JSON.parse(options.body) });
      return Response.json({});
    }
    if (path.endsWith(`/collections/live/documents/${liveId}`) && options.method === 'PATCH') {
      updates.push({ kind: 'public', body: JSON.parse(options.body) });
      return Response.json({});
    }
    throw new Error(`unexpected ${url}`);
  };
  try {
    const response = await shareApi({
      req: {
        raw: new Request('https://share.test/decks/deck/live', {
          method: 'POST',
          headers: { authorization: 'Bearer jwt' },
          body: JSON.stringify({ pageId: 'p1', status: 'presenting' }),
        }),
        headers: { 'x-appwrite-key': 'key' },
      },
    });
    assert.equal(response.status, 200);
    assert.deepEqual(
      updates.map((item) => item.kind),
      ['private', 'public'],
    );
    assert.deepEqual(updates[1].body.data, { pageId: 'p1', status: 'presenting', revision: 1 });
    assert.equal(JSON.stringify(updates[1]).includes(id), false);
    assert.equal(JSON.stringify(updates[1]).includes('owner'), false);
  } finally {
    globalThis.fetch = original;
  }
});

test('링크 발급 시 공개 실시간 행에는 공유 토큰과 발표 내용이 없다', async () => {
  const original = globalThis.fetch;
  const writes = [];
  globalThis.fetch = async (url, options) => {
    const path = String(url);
    if (path.endsWith('/account')) return Response.json({ $id: 'owner' });
    if (path.endsWith('/documents/deck'))
      return Response.json({ data: JSON.stringify(deck), $permissions: ['update("user:owner")'] });
    if (options.method === 'POST' && path.endsWith('/documents')) {
      writes.push({ path, body: JSON.parse(options.body) });
      return Response.json({});
    }
    throw new Error(`unexpected ${url}`);
  };
  try {
    const response = await shareApi({
      req: {
        raw: new Request('https://share.test/links', {
          method: 'POST',
          headers: { authorization: 'Bearer jwt' },
          body: JSON.stringify({ deckId: 'deck', role: 'view', scope: 'slides' }),
        }),
        headers: { 'x-appwrite-key': 'key' },
      },
    });
    assert.equal(response.status, 201);
    const link = await response.json();
    assert.equal(writes.length, 2);
    assert.notEqual(link.id, writes[0].body.documentId);
    assert.equal(writes[0].path.includes('/collections/live/'), true);
    assert.deepEqual(writes[0].body.permissions, ['read("any")']);
    assert.deepEqual(writes[0].body.data, { pageId: 'p1', status: 'waiting', revision: 0 });
    assert.equal(JSON.stringify(writes[0]).includes(link.id), false);
    assert.equal(JSON.stringify(writes[0]).includes(deck.title), false);
  } finally {
    globalThis.fetch = original;
  }
});
