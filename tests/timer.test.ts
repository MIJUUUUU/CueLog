import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RehearsalClock } from '../src/core/timer';
import { exampleDeck, previousSession, Session } from '../src/core/model';
test('pause, resume and revisits retain elapsed time without counting pauses', () => {
  let now = 0;
  const timer = new RehearsalClock('a', () => now);
  timer.resume();
  now = 1000;
  timer.move('b');
  now = 3000;
  timer.pause();
  now = 10000;
  assert.equal(timer.snapshot().total, 3000);
  timer.resume();
  now = 11000;
  timer.move('a');
  now = 12000;
  timer.check();
  timer.pause();
  assert.deepEqual(timer.times, { a: 2000, b: 3000 });
  assert.deepEqual(timer.checks, [{ pageId: 'a', at: 5000 }]);
  timer.pause();
  assert.equal(timer.snapshot().total, 5000);
});
test('comparison excludes other versions and partial sessions', () => {
  const deck = exampleDeck();
  const make = (id: string, version: number, complete: boolean): Session => ({
    id,
    version,
    complete,
    date: '2026-12-01',
    times: {},
    checks: [],
    total: 1000,
  });
  deck.sessions = [
    make('latest', 1, true),
    make('partial', 1, false),
    make('old-version', 2, true),
    make('match', 1, true),
  ];
  assert.equal(previousSession(deck, deck.sessions[0])?.id, 'match');
});
