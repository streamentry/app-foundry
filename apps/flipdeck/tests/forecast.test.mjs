import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextStudy, whenLabel } from '../src/forecast.ts';

const TODAY = '2026-12-14';

function card(id, due, seen) {
  return { id, front: 'f', back: 'b', due, interval: 1, ease: 2.5, reps: 1, lapses: 0, seen };
}

function deck(cards) {
  return { id: 'd', name: 'Deck', cards };
}

test('no decks or empty decks give null', () => {
  assert.equal(nextStudy([], TODAY, 15), null);
  assert.equal(nextStudy([deck([])], TODAY, 15), null);
});

test('one seen card due later gives that day and count 1', () => {
  const r = nextStudy([deck([card('a', '2026-12-17', true)])], TODAY, 15);
  assert.deepEqual(r, { day: '2026-12-17', count: 1 });
  assert.equal(whenLabel(r.day, TODAY), 'in 3 days');
});

test('earliest due day wins and counts cards due by then', () => {
  const r = nextStudy([deck([card('a', '2026-12-16', true), card('b', '2026-12-16', true), card('c', '2026-12-20', true)])], TODAY, 15);
  assert.deepEqual(r, { day: '2026-12-16', count: 2 });
});

test('unseen cards are capped by the daily limit and join tomorrow', () => {
  const unseen = Array.from({ length: 30 }, (_, i) => card(`n${i}`, TODAY, false));
  const r = nextStudy([deck([...unseen, card('a', '2026-12-15', true)])], TODAY, 15);
  assert.deepEqual(r, { day: '2026-12-15', count: 16 });
  assert.equal(whenLabel(r.day, TODAY), 'tomorrow');
});

test('unseen cards with a zero daily limit and no seen cards give null', () => {
  assert.equal(nextStudy([deck([card('n1', TODAY, false)])], TODAY, 0), null);
});

test('whenLabel is today for today and earlier days', () => {
  assert.equal(whenLabel('2026-12-14', TODAY), 'today');
  assert.equal(whenLabel('2026-12-13', TODAY), 'today');
});

test('whenLabel crosses the year boundary', () => {
  assert.equal(whenLabel('2027-01-02', '2026-12-31'), 'in 2 days');
});
