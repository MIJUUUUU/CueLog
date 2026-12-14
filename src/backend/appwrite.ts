import AsyncStorage from '@react-native-async-storage/async-storage';
import { Channel, Client, Realtime } from 'appwrite';
import { Platform } from 'react-native';
import { AuthProvider, normalizeEmail, User } from '../core/auth';
import { Deck } from '../core/model';
import { serverPdfIdOf, toServerPdfRef } from '../core/pdfRefs';
import { localBackend } from './local';
import { Backend, BackendError, ProfilePatch } from './types';

/**
 * Appwrite (the team lead's server while developing), spoken to over its REST API with `fetch` —
 * no SDK, so the same code runs on the web and the iPad and doesn't depend on SDK/server version pairs.
 *
 * - Accounts: Appwrite accounts. Profile fields (nickname, character, consents…) live in the account prefs.
 * - Decks: configured database and collection IDs; one document per deck (ID = the app's deck ID),
 *   readable/writable only by its owner (document security).
 * - PDFs: private Appwrite Storage files, referenced by ID from the deck JSON.
 */
const ENDPOINT = (process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT || '').replace(/\/$/, '');
const PROJECT = process.env.EXPO_PUBLIC_APPWRITE_PROJECT || '';
const DATABASE = process.env.EXPO_PUBLIC_APPWRITE_DATABASE || 'cuelog';
const DECKS = process.env.EXPO_PUBLIC_APPWRITE_COLLECTION || 'decks';
const PDF_BUCKET = process.env.EXPO_PUBLIC_APPWRITE_PDF_BUCKET || '';
const SHARE_API = (process.env.EXPO_PUBLIC_SHARE_API_URL || '').replace(/\/$/, '');
const LIVE_TABLE = process.env.EXPO_PUBLIC_APPWRITE_LIVE_TABLE || '';
/** Appwrite's cookie fallback for clients that can't keep its cookie (the iPad, strict browsers). */
const FALLBACK_KEY = 'cuelog:appwrite-session';
const OAUTH_STATE_KEY = 'cuelog:oauth:state';
const OAUTH_QUERY = 'cuelogOAuth';

let fallbackCookies: string | null = null;
const fallbackReady = AsyncStorage.getItem(FALLBACK_KEY)
  .then((v) => (fallbackCookies = v))
  .catch(() => null);

type AppwriteError = { message?: string; code?: number; type?: string };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await send(method, path, body === undefined ? undefined : JSON.stringify(body), {
    'Content-Type': 'application/json',
  });
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

async function send(method: string, path: string, body?: BodyInit, extraHeaders: Record<string, string> = {}) {
  await fallbackReady;
  let response: Response;
  try {
    response = await fetch(`${ENDPOINT}${path}`, {
      method,
      credentials: 'include',
      headers: {
        'X-Appwrite-Project': PROJECT,
        'X-Appwrite-Response-Format': '1.6.0',
        ...(Platform.OS !== 'web' ? { 'X-Appwrite-Platform': 'ios' } : {}),
        ...(fallbackCookies ? { 'X-Fallback-Cookies': fallbackCookies } : {}),
        ...extraHeaders,
      },
      body,
    });
  } catch {
    throw new Error('network');
  }
  const fallback = response.headers.get('X-Fallback-Cookies');
  if (fallback) {
    fallbackCookies = fallback;
    AsyncStorage.setItem(FALLBACK_KEY, fallback).catch(() => {});
  }
  if (response.status === 429) throw new BackendError('시도가 너무 많아요. 잠시 후 다시 시도해주세요.');
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as AppwriteError | null;
    throw Object.assign(new Error(data?.message || `HTTP ${response.status}`), data);
  }
  return response;
}

const errorType = (e: unknown) => (e as AppwriteError)?.type || '';
const errorCode = (e: unknown) => (e as AppwriteError)?.code || 0;

// ---- accounts ----

type Prefs = {
  nickname?: string;
  signupName?: string;
  provider?: User['provider'];
  avatar?: number;
  agreedAt?: string;
  marketing?: boolean;
};
type Account = { $id: string; name: string; email: string; registration?: string; $createdAt?: string; prefs: Prefs };

const toUser = (a: Account): User => ({
  id: a.$id,
  name: a.prefs.nickname || a.name,
  signupName: a.prefs.signupName || a.name,
  email: a.email,
  createdAt: a.registration || a.$createdAt || new Date().toISOString(),
  provider: a.prefs.provider || 'email',
  avatar: a.prefs.avatar,
  agreedAt: a.prefs.agreedAt,
  marketing: a.prefs.marketing,
});

const newId = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).slice(0, 20);

function startOAuth(provider: AuthProvider) {
  if (Platform.OS !== 'web' || typeof window === 'undefined')
    throw new BackendError('이 기기의 소셜 로그인은 아직 준비 중이에요.');
  if (!ENDPOINT || !PROJECT) throw new BackendError('로그인 서버 설정을 확인해주세요.');
  const state = Array.from(window.crypto.getRandomValues(new Uint8Array(24)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  window.sessionStorage.setItem(OAUTH_STATE_KEY, state);
  const callback = new URL(window.location.pathname, window.location.origin);
  const shareId = new URL(window.location.href).searchParams.get('share');
  if (shareId) callback.searchParams.set('share', shareId);
  callback.searchParams.set(OAUTH_QUERY, provider);
  const failure = new URL(callback);
  failure.searchParams.set('failed', '1');
  const login = new URL(`${ENDPOINT}/account/tokens/oauth2/${provider}`);
  login.searchParams.set('project', PROJECT);
  login.searchParams.set('success', callback.toString());
  login.searchParams.set('failure', failure.toString());
  login.searchParams.set('state', state);
  window.location.assign(login.toString());
}

async function completeOAuthRedirect(): Promise<User | null> {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const url = new URL(window.location.href);
  const provider = url.searchParams.get(OAUTH_QUERY);
  if (!provider) return null;
  const expected = window.sessionStorage.getItem(OAUTH_STATE_KEY);
  const received = url.searchParams.get('state');
  const tokenId = url.searchParams.get('tokenId');
  const secret = url.searchParams.get('secret');
  const failed = url.searchParams.has('failed') || url.searchParams.has('error');
  window.sessionStorage.removeItem(OAUTH_STATE_KEY);
  for (const key of [OAUTH_QUERY, 'failed', 'error', 'error_description', 'state', 'tokenId', 'secret'])
    url.searchParams.delete(key);
  window.history.replaceState(window.history.state, '', url.toString());
  if (!expected || received !== expected) throw new BackendError('로그인 확인에 실패했어요. 다시 시도해주세요.');
  if (failed || !tokenId || !secret)
    throw new BackendError(
      `${provider === 'kakao' ? '카카오' : 'Google'} 로그인을 완료하지 못했어요. 다시 시도해주세요.`,
    );
  await request('POST', '/account/sessions/token', { tokenId, secret });
  let account = await request<Account>('GET', '/account');
  if (!account.prefs?.provider && (provider === 'google' || provider === 'kakao')) {
    try {
      account = await request<Account>('PATCH', '/account/prefs', {
        prefs: { ...account.prefs, provider, signupName: account.name },
      });
    } catch {
      // Profile metadata is optional; an established session must still be usable.
    }
  }
  return toUser(account);
}

async function startSession(email: string, password: string) {
  try {
    await request('POST', '/account/sessions/email', { email, password });
  } catch (e) {
    // Signed in already (e.g. another tab): end that session and try once more.
    if (errorType(e) !== 'user_session_already_exists') throw e;
    await request('DELETE', '/account/sessions/current').catch(() => {});
    await request('POST', '/account/sessions/email', { email, password });
  }
}

const deckCache = new Map<string, string>(); // deck id → JSON last saved, to send only what changed
let liveQueue: Promise<unknown> = Promise.resolve();

async function shareRequest<T>(method: string, path: string, body?: unknown, anonymous = false): Promise<T> {
  if (!SHARE_API) throw new BackendError('공유 서버 주소가 아직 설정되지 않았어요.');
  let jwt: string | undefined;
  if (!anonymous) jwt = (await request<{ jwt: string }>('POST', '/account/jwts')).jwt;
  let response: Response;
  try {
    response = await fetch(`${SHARE_API}${path}`, {
      method,
      headers: {
        ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new BackendError('공유 서버에 연결하지 못했어요.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok)
    throw Object.assign(new BackendError(data?.message || '공유 요청을 처리하지 못했어요.'), { code: response.status });
  return data as T;
}

async function sharedPdf(id: string): Promise<Blob> {
  if (!SHARE_API) throw new BackendError('공유 서버 주소가 아직 설정되지 않았어요.');
  let jwt: string | undefined;
  try {
    jwt = (await request<{ jwt: string }>('POST', '/account/jwts')).jwt;
  } catch (error) {
    if (errorCode(error) !== 401) throw error;
  }
  const response = await fetch(`${SHARE_API}/links/${id}/pdf`, {
    headers: jwt ? { Authorization: `Bearer ${jwt}` } : {},
  });
  if (!response.ok) throw new BackendError('공유 PDF를 불러오지 못했어요.');
  return response.blob();
}

export const appwriteBackend: Backend = {
  name: 'appwrite',
  auth: {
    async current() {
      const oauthUser = await completeOAuthRedirect();
      if (oauthUser) return oauthUser;
      try {
        return toUser(await request<Account>('GET', '/account'));
      } catch (e) {
        if (errorCode(e) === 401) return null;
        throw e;
      }
    },
    async signUp({ name, email, password }) {
      const address = normalizeEmail(email);
      try {
        await request('POST', '/account', { userId: newId(), email: address, password, name: name.trim() });
      } catch (e) {
        if (errorCode(e) === 409) throw new BackendError('이미 가입된 이메일이에요. 로그인해주세요.');
        if (errorCode(e) === 429) throw new BackendError('시도가 너무 많아요. 잠시 후 다시 시도해주세요.');
        if (errorType(e) === 'password_recently_used' || errorType(e) === 'password_personal_data')
          throw new BackendError('다른 비밀번호를 사용해주세요.');
        if (errorCode(e) === 400)
          throw new BackendError('이메일 또는 비밀번호 형식을 확인해주세요. 비밀번호는 8자 이상이에요.');
        throw e;
      }
      await startSession(address, password);
      const prefs: Prefs = { nickname: name.trim().slice(0, 12), signupName: name.trim(), provider: 'email' };
      return toUser(await request<Account>('PATCH', '/account/prefs', { prefs }));
    },
    async signIn({ email, password }) {
      try {
        await startSession(normalizeEmail(email), password);
      } catch (e) {
        if (errorCode(e) === 401 || errorCode(e) === 400) throw new BackendError('이메일 또는 비밀번호가 맞지 않아요.');
        if (errorCode(e) === 429) throw new BackendError('시도가 너무 많아요. 잠시 후 다시 시도해주세요.');
        throw e;
      }
      return toUser(await request<Account>('GET', '/account'));
    },
    startOAuth,
    async signOut() {
      deckCache.clear();
      await request('DELETE', '/account/sessions/current').catch(() => {});
      fallbackCookies = null;
      await AsyncStorage.removeItem(FALLBACK_KEY).catch(() => {});
    },
    async updateProfile(_userId, patch: ProfilePatch) {
      const account = await request<Account>('GET', '/account');
      const prefs: Prefs = { ...account.prefs };
      if (patch.name !== undefined) prefs.nickname = patch.name;
      if (patch.avatar !== undefined) prefs.avatar = patch.avatar;
      if (patch.marketing !== undefined) prefs.marketing = patch.marketing;
      if (patch.agreedAt !== undefined) prefs.agreedAt = patch.agreedAt;
      return toUser(await request<Account>('PATCH', '/account/prefs', { prefs }));
    },
  },
  decks: {
    async load(_userId) {
      type Doc = { $id: string; data: string };
      const docs: Doc[] = [];
      // Row-level security returns only documents the signed-in user can read.
      try {
        for (let offset = 0; ; offset += 100) {
          const query = [
            JSON.stringify({ method: 'limit', values: [100] }),
            JSON.stringify({ method: 'offset', values: [offset] }),
          ]
            .map((q) => `queries[]=${encodeURIComponent(q)}`)
            .join('&');
          const page = await request<{ documents: Doc[] }>(
            'GET',
            `/databases/${DATABASE}/collections/${DECKS}/documents?${query}`,
          );
          docs.push(...page.documents);
          if (page.documents.length < 100) break;
        }
      } catch (e) {
        if (errorCode(e) === 401) throw new BackendError('로그인 세션이 만료됐어요. 로그아웃 후 다시 로그인해주세요.');
        if (errorType(e) === 'database_not_found')
          throw new BackendError(`서버에서 데이터베이스 ID ${DATABASE}를 찾지 못했어요. Appwrite 설정을 확인해주세요.`);
        if (errorType(e) === 'collection_not_found')
          throw new BackendError(`서버에서 컬렉션 ID ${DECKS}를 찾지 못했어요. Appwrite 설정을 확인해주세요.`);
        if (errorCode(e) === 403 || errorCode(e) === 404)
          throw new BackendError(
            '발표 저장소를 찾거나 읽을 수 없어요. 관리자에게 cuelog/decks 설정과 권한을 확인해주세요.',
          );
        if (errorCode(e) === 400)
          throw new BackendError('발표 목록 조회 설정에 오류가 있어요. 관리자에게 테이블 설정을 확인해주세요.');
        throw e;
      }
      deckCache.clear();
      docs.forEach((d) => deckCache.set(d.$id, d.data));
      return docs.length ? docs.map((d) => JSON.parse(d.data) as Deck) : null;
    },
    async save(userId, decks) {
      const path = `/databases/${DATABASE}/collections/${DECKS}/documents`;
      const owner = `user:${userId}`;
      const permissions = [`read("${owner}")`, `update("${owner}")`, `delete("${owner}")`];
      const seen = new Set<string>();
      for (const deck of decks) {
        seen.add(deck.id);
        const data = JSON.stringify(deck);
        if (deckCache.get(deck.id) === data) continue;
        const fields = { data };
        if (deckCache.has(deck.id)) {
          const current = await request<{ data: string }>('GET', `${path}/${deck.id}`);
          if (current.data !== deckCache.get(deck.id))
            throw new BackendError('다른 사람이 발표를 수정했어요. 새로고침 후 다시 확인해주세요.');
          await request('PATCH', `${path}/${deck.id}`, { data: fields });
        } else await request('POST', path, { documentId: deck.id, data: fields, permissions });
        deckCache.set(deck.id, data);
      }
      for (const id of [...deckCache.keys()]) {
        if (seen.has(id)) continue;
        await request('DELETE', `${path}/${id}`).catch((e) => {
          if (errorCode(e) !== 404) throw e;
        });
        deckCache.delete(id);
      }
    },
  },
  files: {
    async savePdf(file) {
      if (!PDF_BUCKET) throw new BackendError('PDF 저장소가 설정되지 않았어요. 관리자에게 알려주세요.');
      if (!file.size || file.size > 20 * 1024 * 1024) throw new BackendError('PDF는 20MB 이하로 선택해주세요.');
      const id = newId();
      const path = `/storage/buckets/${PDF_BUCKET}/files`;
      const chunkSize = 5 * 1024 * 1024;
      const owner = toUser(await request<Account>('GET', '/account')).id;
      const permissions = ['read', 'update', 'delete'].map((action) => `${action}("user:${owner}")`);
      try {
        for (let start = 0; start < file.size; start += chunkSize) {
          const end = Math.min(start + chunkSize, file.size);
          const form = new FormData();
          form.append('fileId', id);
          form.append('file', file.slice(start, end, 'application/pdf'), 'presentation.pdf');
          permissions.forEach((permission) => form.append('permissions[]', permission));
          await send('POST', path, form, {
            ...(file.size > chunkSize ? { 'Content-Range': `bytes ${start}-${end - 1}/${file.size}` } : {}),
            ...(start > 0 ? { 'X-Appwrite-ID': id } : {}),
          });
        }
      } catch (error) {
        if (errorCode(error) === 404)
          throw new BackendError('PDF 저장소를 찾지 못했어요. Appwrite 버킷 설정을 확인해주세요.');
        if (errorCode(error) === 403)
          throw new BackendError('PDF 저장소 권한이 없어요. Appwrite 버킷 권한을 확인해주세요.');
        throw error;
      }
      return toServerPdfRef(id);
    },
    async loadPdf(ref) {
      const id = serverPdfIdOf(ref);
      if (!id) return localBackend.files.loadPdf(ref); // PDFs imported before server storage was enabled.
      if (!PDF_BUCKET) throw new BackendError('PDF 저장소가 설정되지 않았어요. 관리자에게 알려주세요.');
      const response = await send('GET', `/storage/buckets/${PDF_BUCKET}/files/${id}/download`);
      return response.blob();
    },
  },
  share: {
    create: (deckId, role, scope) => shareRequest('POST', '/links', { deckId, role, scope }),
    async list(deckId) {
      return (await shareRequest<{ links: import('../core/sharing').ShareLink[] }>('GET', `/decks/${deckId}/links`))
        .links;
    },
    revoke: (id) => shareRequest('DELETE', `/links/${id}`),
    read: (id, anonymous) => shareRequest('GET', `/links/${id}`, undefined, anonymous),
    async editPage(id, pageId, script, expectedUpdated) {
      return (
        await shareRequest<{ updated: string }>('PATCH', `/links/${id}/page`, { pageId, script, expectedUpdated })
      ).updated;
    },
    loadPdf: sharedPdf,
    publishLive(deckId, pageId, status) {
      const task = liveQueue
        .catch(() => {})
        .then(() => shareRequest<void>('POST', `/decks/${deckId}/live`, { pageId, status }));
      liveQueue = task;
      return task;
    },
    async subscribeLive(liveChannelId, onChange) {
      if (Platform.OS !== 'web') return () => {};
      if (!LIVE_TABLE || !liveChannelId) throw new BackendError('실시간 공유 설정을 확인해주세요.');
      const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT);
      const realtime = new Realtime(client);
      const subscription = await realtime.subscribe(
        Channel.tablesdb(DATABASE).table(LIVE_TABLE).row(liveChannelId),
        onChange,
      );
      return () => {
        void subscription.close();
        void realtime.disconnect();
      };
    },
  },
};
