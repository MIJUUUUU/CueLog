import test from 'node:test';
import assert from 'node:assert/strict';
import { newDeck } from '../src/core/model';
import {
  isDataUrl,
  orphanPdfIds,
  pdfIdOf,
  serverPdfIdOf,
  sharePdfIdOf,
  toPdfRef,
  toServerPdfRef,
} from '../src/core/pdfRefs';

const deckWith = (pdf?: string) => ({ ...newDeck('발표', 600), pdf });

test('PDF reference round-trips and ignores other values', () => {
  assert.equal(pdfIdOf(toPdfRef('abc')), 'abc');
  assert.equal(pdfIdOf('data:application/pdf;base64,AAAA'), null);
  assert.equal(pdfIdOf(undefined), null);
  assert.equal(serverPdfIdOf(toServerPdfRef('xyz')), 'xyz');
  assert.equal(serverPdfIdOf(toPdfRef('abc')), null);
  assert.equal(pdfIdOf(toServerPdfRef('xyz')), null);
  assert.equal(sharePdfIdOf('share-pdf:link123:file456'), 'link123');
  assert.equal(isDataUrl('data:application/pdf;base64,AAAA'), true);
  assert.equal(isDataUrl(toPdfRef('abc')), false);
});

test('only PDFs no deck uses are orphans', () => {
  const decks = [deckWith(toPdfRef('a')), deckWith(), deckWith('file:///x.pdf')];
  assert.deepEqual(orphanPdfIds(['a', 'b', 'c'], decks), ['b', 'c']);
});

test('PDFs not yet saved in a deck are kept', () => {
  assert.deepEqual(orphanPdfIds(['a', 'b'], [], new Set(['b'])), ['a']);
});
