import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyStyle, remapAnnotations, runs, segments, selectionStyle } from '../src/core/annotations';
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
test('editing inside a mark keeps it and resizes it, other marks are untouched', () => {
  const second: Annotation = { id: 'b', start: 6, end: 8, quote: '시작', color: 'blue', memo: '' };
  const result = remapAnnotations('오늘 발표 시작', '오늘 발표회 시작'.replace('표회', '회표'), [mark, second]);
  assert.equal(result[0].quote, '발회표');
  assert.equal(result[1].start, 7);
  assert.equal(result[1].quote, '시작');
});
test('retyping a whole mark keeps its style, deleting it removes it, typing at its edge stays plain', () => {
  assert.equal(remapAnnotations('오늘 발표 시작', '오늘 소개 시작', [mark])[0].quote, '소개');
  assert.deepEqual(remapAnnotations('오늘 발표 시작', '오늘  시작', [mark]), []);
  assert.equal(remapAnnotations('오늘 발표 시작', '오늘 발표! 시작', [mark])[0].quote, '발표');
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
test('format bar styles layer like a highlighter and toggle off on part of a mark', () => {
  const text = '오늘 발표 시작';
  let marks = applyStyle(text, [], 0, 5, { color: 'yellow' });
  marks = applyStyle(text, marks, 3, 8, { underline: true });
  const pieces = runs(text, marks).map((r) => [r.text, r.style.color ?? '', !!r.style.underline]);
  assert.deepEqual(pieces, [
    ['오늘 ', 'yellow', false],
    ['발표', 'yellow', true],
    [' 시작', '', true],
  ]);
  assert.equal(selectionStyle(text, marks, 3, 5).underline, true);
  assert.equal(selectionStyle(text, marks, 0, 5).underline, undefined);
  marks = applyStyle(text, marks, 0, 8, { color: 'none', underline: false });
  assert.deepEqual(marks, []);
});
