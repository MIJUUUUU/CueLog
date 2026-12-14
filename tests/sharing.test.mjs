import test from 'node:test';
import assert from 'node:assert/strict';
import {
  projectDeck,
  validOptions,
  ownerCanEdit,
  linkNeedsLogin,
  canEditLink,
  remapAnnotations,
} from '../server/share-api/logic.mjs';

const deck = {
  title: '발표',
  pdf: 'appwrite-pdf:private',
  sessions: [{ private: true }],
  pages: [{ id: 'p1', title: '도입', script: '대본', note: '비밀 메모', annotations: [{ memo: '비밀' }], pdfPage: 1 }],
};

test('자료만 링크에는 대본, 메모, 연습 기록이 없다', () => {
  const shared = projectDeck(deck, 'slides', 'share-pdf:link:file');
  assert.equal(shared.pages[0].script, undefined);
  assert.equal(JSON.stringify(shared).includes('비밀'), false);
  assert.equal(JSON.stringify(shared).includes('sessions'), false);
  assert.equal(shared.pdf, 'share-pdf:link:file');
});

test('자료와 대본 링크에도 개인 메모와 기록은 없다', () => {
  const shared = projectDeck(deck, 'slides_and_script', null);
  assert.equal(shared.pages[0].script, '대본');
  assert.equal(JSON.stringify(shared).includes('비밀'), false);
  assert.equal(JSON.stringify(shared).includes('sessions'), false);
});

test('수정 링크는 로그인과 대본 공개 범위가 필요하다', () => {
  assert.equal(validOptions('edit', 'slides'), false);
  assert.equal(validOptions('edit', 'slides_and_script'), true);
  assert.equal(linkNeedsLogin('practice'), true);
  assert.equal(linkNeedsLogin('view'), false);
  assert.equal(canEditLink({ role: 'edit' }, null), false);
  assert.equal(canEditLink({ role: 'edit' }, 'user'), true);
  assert.equal(canEditLink({ role: 'practice' }, 'user'), false);
  assert.equal(ownerCanEdit({ $permissions: ['update("user:owner")'] }, 'stranger'), false);
});

test('공동 수정 후에도 개인 메모가 붙은 글자 범위를 이동한다', () => {
  const annotations = [{ id: 'a', start: 3, end: 5, quote: '메모', memo: '비밀' }];
  assert.deepEqual(remapAnnotations('앞에 메모', '새로 앞에 메모', annotations), [
    { id: 'a', start: 6, end: 8, quote: '메모', memo: '비밀' },
  ]);
});
