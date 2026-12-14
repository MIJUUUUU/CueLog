import { randomBytes } from 'node:crypto';
import { canEditLink, linkNeedsLogin, ownerCanEdit, projectDeck, remapAnnotations, validOptions } from './logic.mjs';

const endpoint = (process.env.APPWRITE_FUNCTION_API_ENDPOINT || process.env.CUELOG_APPWRITE_ENDPOINT || '').replace(
  /\/$/,
  '',
);
const project = process.env.APPWRITE_FUNCTION_PROJECT_ID || process.env.CUELOG_APPWRITE_PROJECT;
const database = process.env.CUELOG_DATABASE;
const decksTable = process.env.CUELOG_DECKS_TABLE;
const linksTable = process.env.CUELOG_LINKS_TABLE;
const liveTable = process.env.CUELOG_LIVE_TABLE;
const pdfBucket = process.env.CUELOG_PDF_BUCKET;

function json(value, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
    },
  });
}

function appwrite(key, method, path, body, jwt) {
  return fetch(`${endpoint}${path}`, {
    method,
    headers: {
      'x-appwrite-project': project,
      'x-appwrite-response-format': '1.6.0',
      ...(key ? { 'x-appwrite-key': key } : {}),
      ...(jwt ? { 'x-appwrite-jwt': jwt } : {}),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function api(key, method, path, body, jwt) {
  const response = await appwrite(key, method, path, body, jwt);
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) throw Object.assign(new Error(data?.message || 'Appwrite error'), { status: response.status });
  return data;
}

const deckPath = (id) => `/databases/${database}/collections/${decksTable}/documents/${id}`;
const linksPath = `/databases/${database}/collections/${linksTable}/documents`;
const linkPath = (id) => `${linksPath}/${id}`;
const livePath = (id) => `/databases/${database}/collections/${liveTable}/documents/${id}`;
const liveRowsPath = `/databases/${database}/collections/${liveTable}/documents`;

async function actor(request) {
  const jwt = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!jwt) return null;
  try {
    return await api(null, 'GET', '/account', undefined, jwt);
  } catch {
    return null;
  }
}

async function getLink(key, id) {
  const row = await api(key, 'GET', linkPath(id));
  return { row, link: JSON.parse(row.data) };
}

async function getDeck(key, id) {
  const row = await api(key, 'GET', deckPath(id));
  return { row, deck: JSON.parse(row.data) };
}

async function saveLink(key, id, link) {
  await api(key, 'PATCH', linkPath(id), { data: { data: JSON.stringify(link) } });
}

async function linksForDeck(key, deckId) {
  const items = [];
  for (let offset = 0; ; offset += 100) {
    const queries = [
      { method: 'equal', attribute: 'deckId', values: [deckId] },
      { method: 'limit', values: [100] },
      { method: 'offset', values: [offset] },
    ]
      .map((query) => `queries[]=${encodeURIComponent(JSON.stringify(query))}`)
      .join('&');
    const page = await api(key, 'GET', `${linksPath}?${queries}`);
    items.push(...page.documents);
    if (page.documents.length < 100) return items;
  }
}

function bad(status, message) {
  return json({ message }, status);
}

const validDeckId = (id) => typeof id === 'string' && /^[a-z0-9]{1,36}$/.test(id);

/** Deploy as an Appwrite Function with a domain. Only the function gets the ephemeral API key. */
export default async function shareApi({ req }) {
  const request = req.raw;
  const url = new URL(request.url);
  const parts = url.pathname.split('/').filter(Boolean);
  const key = req.headers['x-appwrite-key'] || process.env.APPWRITE_FUNCTION_API_KEY;
  if (request.method === 'OPTIONS')
    return new Response(null, {
      status: 204,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'access-control-allow-headers': 'Authorization, Content-Type',
      },
    });
  if (!endpoint || !project || !database || !decksTable || !linksTable || !liveTable || !pdfBucket || !key)
    return bad(503, '공유 서버 설정이 완료되지 않았어요.');
  try {
    const user = await actor(request);
    if (parts[0] === 'decks' && !validDeckId(parts[1])) return bad(400, '발표 ID가 올바르지 않아요.');
    if (parts[0] === 'decks' && parts[1] && parts[2] === 'links' && request.method === 'GET') {
      if (!user) return bad(401, '로그인이 필요해요.');
      const { row } = await getDeck(key, parts[1]);
      if (!ownerCanEdit(row, user.$id)) return bad(403, '발표 소유자만 공유 링크를 관리할 수 있어요.');
      const rows = await linksForDeck(key, parts[1]);
      return json({ links: rows.map((item) => ({ id: item.$id, ...JSON.parse(item.data) })) });
    }
    if (parts[0] === 'decks' && parts[1] && parts[2] === 'live' && request.method === 'POST') {
      if (!user) return bad(401, '로그인이 필요해요.');
      const { row, deck } = await getDeck(key, parts[1]);
      if (!ownerCanEdit(row, user.$id)) return bad(403, '발표 소유자만 진행할 수 있어요.');
      const body = await request.json();
      if (
        !['waiting', 'presenting', 'ended'].includes(body.status) ||
        !deck.pages.some((page) => page.id === body.pageId)
      )
        return bad(400, '발표 페이지가 올바르지 않아요.');
      const rows = await linksForDeck(key, parts[1]);
      await Promise.all(
        rows.map(async (item) => {
          const link = JSON.parse(item.data);
          link.live = { pageId: body.pageId, status: body.status, revision: (link.live?.revision || 0) + 1 };
          await saveLink(key, item.$id, link);
          await api(key, 'PATCH', livePath(link.liveChannelId), { data: link.live });
        }),
      );
      return json({ ok: true });
    }
    if (parts[0] !== 'links') return bad(404, '공유 링크를 찾지 못했어요.');
    if (parts.length === 1 && request.method === 'POST') {
      if (!user) return bad(401, '로그인이 필요해요.');
      const { deckId, role, scope } = await request.json();
      if (!validDeckId(deckId) || !validOptions(role, scope)) return bad(400, '공유 범위를 확인해주세요.');
      const { row, deck } = await getDeck(key, deckId);
      if (!ownerCanEdit(row, user.$id)) return bad(403, '발표 소유자만 공유할 수 있어요.');
      const id = randomBytes(16).toString('hex');
      const liveChannelId = randomBytes(16).toString('hex');
      const link = {
        deckId,
        ownerId: user.$id,
        role,
        scope,
        createdAt: new Date().toISOString(),
        liveChannelId,
        live: { pageId: deck.pages[0].id, status: 'waiting', revision: 0 },
      };
      await api(key, 'POST', liveRowsPath, {
        documentId: liveChannelId,
        data: link.live,
        permissions: ['read("any")'],
      });
      try {
        await api(key, 'POST', linksPath, { documentId: id, data: { deckId, data: JSON.stringify(link) } });
      } catch (error) {
        await api(key, 'DELETE', livePath(liveChannelId)).catch(() => {});
        throw error;
      }
      return json({ id, ...link }, 201);
    }
    const id = parts[1];
    if (!id || !/^[a-f0-9]{32}$/.test(id)) return bad(404, '공유 링크를 찾지 못했어요.');
    const { link } = await getLink(key, id);
    if (request.method === 'DELETE' && parts.length === 2) {
      if (!user || user.$id !== link.ownerId) return bad(403, '공유를 중지할 권한이 없어요.');
      await api(key, 'DELETE', linkPath(id));
      if (link.liveChannelId) await api(key, 'DELETE', livePath(link.liveChannelId)).catch(() => {});
      return json({ ok: true });
    }
    if (linkNeedsLogin(link.role) && !user) return bad(401, '이 링크는 Cuelog 로그인이 필요해요.');
    const { row, deck } = await getDeck(key, link.deckId);
    if (!ownerCanEdit(row, link.ownerId)) return bad(410, '공유가 종료됐어요.');
    if (parts[2] === 'pdf' && request.method === 'GET') {
      const fileId = deck.pdf?.startsWith('appwrite-pdf:') ? deck.pdf.slice('appwrite-pdf:'.length) : null;
      if (!fileId) return bad(404, '공유할 PDF가 없어요.');
      const file = await appwrite(key, 'GET', `/storage/buckets/${pdfBucket}/files/${fileId}/download`);
      if (!file.ok) return bad(file.status, 'PDF를 불러오지 못했어요.');
      return new Response(file.body, {
        status: 200,
        headers: { 'content-type': 'application/pdf', 'cache-control': 'no-store', 'access-control-allow-origin': '*' },
      });
    }
    if (parts[2] === 'page' && request.method === 'PATCH') {
      if (!canEditLink(link, user?.$id)) return bad(403, '대본을 수정할 권한이 없어요.');
      const body = await request.json();
      if (typeof body.script !== 'string' || body.script.length > 100000 || typeof body.pageId !== 'string')
        return bad(400, '대본 형식을 확인해주세요.');
      if (deck.updated !== body.expectedUpdated)
        return bad(409, '다른 사람이 먼저 수정했어요. 새로고침 후 다시 시도해주세요.');
      const page = deck.pages.find((item) => item.id === body.pageId);
      if (!page) return bad(404, '페이지를 찾지 못했어요.');
      const next = {
        ...deck,
        updated: new Date().toISOString(),
        pages: deck.pages.map((item) =>
          item.id === body.pageId
            ? {
                ...item,
                script: body.script,
                annotations: remapAnnotations(item.script || '', body.script, item.annotations),
              }
            : item,
        ),
      };
      await api(key, 'PATCH', deckPath(link.deckId), { data: { data: JSON.stringify(next) } });
      return json({ updated: next.updated });
    }
    if (parts.length === 2 && request.method === 'GET') {
      const fileId = deck.pdf?.startsWith('appwrite-pdf:') ? deck.pdf.slice('appwrite-pdf:'.length) : null;
      const pdfRef = fileId ? `share-pdf:${id}:${fileId}` : null;
      return json({
        id,
        role: link.role,
        scope: link.scope,
        live: link.live,
        liveChannelId: link.liveChannelId,
        updated: deck.updated,
        deck: projectDeck(deck, link.scope, pdfRef),
      });
    }
    return bad(404, '요청을 찾지 못했어요.');
  } catch (error) {
    if (error.status === 404) return bad(404, '공유 링크 또는 발표를 찾지 못했어요.');
    if (error.status === 401) return bad(401, '로그인이 필요해요.');
    return bad(500, '공유 서버에서 요청을 처리하지 못했어요.');
  }
}
