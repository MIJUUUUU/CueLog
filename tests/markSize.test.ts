import assert from 'node:assert/strict';
import test from 'node:test';
import { MARK_FONT, sizeRatio } from '../src/core/annotations';

test('typed mark size is kept inside the allowed range', () => {
  assert.equal(sizeRatio(30, 20), 1.5);
  assert.equal(sizeRatio(99, 20), MARK_FONT.max / 20);
  assert.equal(sizeRatio(3, 20), MARK_FONT.min / 20);
});

test('same size as the script or invalid input clears the ratio', () => {
  assert.equal(sizeRatio(22, 22), undefined);
  assert.equal(sizeRatio(NaN, 22), undefined);
});
