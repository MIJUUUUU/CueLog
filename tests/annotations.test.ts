import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remapAnnotations, segments } from '../src/core/annotations';
import { Annotation, exampleDeck, previousSession, Session } from '../src/core/model';
const mark: Annotation = { id: 'a', start: 3, end: 5, quote: '발표', color: 'yellow', memo: '천천히' };
test('annotations move with edits before them and retain exact selected text', () => {
  const text = '오늘 발표 시작';
  const result = remapAnnotations(text, '함께 ' + text, [mark]);
  assert.equal(result[0].start, 6);
  assert.equal(result[0].end, 8);
  assert.equal(result[0].memo, '천천히');
  assert.equal(segments('함께 ' + text, result).find((p) => p.annotation)?.text, '발표');
});
test('editing annotated text removes only the invalidated anchor', () => {
  const second: Annotation = { id: 'b', start: 6, end: 8, quote: '시작', color: 'blue', memo: '' };
  const result = remapAnnotations('오늘 발표 시작', '오늘 소개 시작', [mark, second]);
  assert.deepEqual(result, [second]);
});
test('overlapping highlights do not duplicate or lose script text', () => {
  const text = '오늘 발표 시작';
  const overlapping: Annotation = { ...mark, id: 'b', start: 0, end: 5, quote: '오늘 발표', color: 'blue' };
  assert.equal(
    segments(text, [mark, overlapping])
      .map((p) => p.text)
      .join(''),
    text,
  );
  assert.equal(
    segments(text, [{ ...mark, quote: '다름' }]).some((p) => p.annotation),
    false,
  );
});
test('live rehearsal comparison does not mix ordinary practice', () => {
  const d = exampleDeck();
  const base: Session = {
    id: 'new',
    version: 1,
    date: '2026-12-01',
    total: 1000,
    times: {},
    checks: [],
    complete: true,
    mode: 'present',
  };
  d.sessions = [base, { ...base, id: 'practice', mode: 'practice' }, { ...base, id: 'live' }];
  assert.equal(previousSession(d, base)?.id, 'live');
});
