import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toolbarPosition } from '../src/core/selection';
import { remapAnnotations, segments } from '../src/core/annotations';
test('toolbar sits above selection when space permits', () => {
  assert.deepEqual(
    toolbarPosition({ left: 120, top: 300, bottom: 330 }, { width: 1000, height: 800 }, { width: 380, height: 60 }),
    { left: 120, top: 230 },
  );
});
test('toolbar falls below top edge and stays within right edge', () => {
  assert.deepEqual(
    toolbarPosition({ left: 950, top: 20, bottom: 50 }, { width: 1000, height: 800 }, { width: 380, height: 60 }),
    { left: 612, top: 60 },
  );
});
test('text style and memo survive edits outside selected phrase', () => {
  const a = {
    id: 'styled',
    start: 0,
    end: 2,
    quote: '대본',
    color: 'pink' as const,
    memo: '강조',
    bold: true,
    size: 1.2,
  };
  const moved = remapAnnotations('대본 읽기', '우리 대본 읽기', [a]);
  const styled = segments('우리 대본 읽기', moved).find((s) => s.annotation)?.annotation;
  assert.equal(styled?.bold, true);
  assert.equal(styled?.size, 1.2);
  assert.equal(styled?.memo, '강조');
  assert.equal(styled?.color, 'pink');
});
