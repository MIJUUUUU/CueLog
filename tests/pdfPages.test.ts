import assert from 'node:assert/strict';
import test from 'node:test';
import { newPage, Page } from '../src/core/model';
import { pagesForPdf } from '../src/core/pdfPages';

const page = (script: string, pdfPage?: number): Page => ({ ...newPage(), script, pdfPage });

test('a new PDF keeps the script of each page number', () => {
  const old = [page('하나', 1), page('둘', 2), page('셋', 3)];
  const { pages, kept, leftover } = pagesForPdf(old, 4);
  assert.deepEqual(
    pages.map((p) => [p.pdfPage, p.script]),
    [
      [1, '하나'],
      [2, '둘'],
      [3, '셋'],
      [4, ''],
    ],
  );
  assert.equal(pages[0].id, old[0].id);
  assert.equal(kept, 3);
  assert.equal(leftover, 0);
});

test('a shorter PDF keeps the extra scripts at the end, empty ones are dropped', () => {
  const { pages, leftover } = pagesForPdf([page('하나', 1), page('둘', 2), page('셋', 3), page('', 4)], 2);
  assert.deepEqual(
    pages.map((p) => [p.pdfPage ?? null, p.script]),
    [
      [1, '하나'],
      [2, '둘'],
      [null, '셋'],
    ],
  );
  assert.equal(leftover, 1);
});

test('scripts written before any PDF go onto the PDF pages in order', () => {
  const { pages } = pagesForPdf([page('도입'), page('본론')], 3);
  assert.deepEqual(
    pages.map((p) => [p.pdfPage, p.script]),
    [
      [1, '도입'],
      [2, '본론'],
      [3, ''],
    ],
  );
});
