import assert from 'node:assert/strict';
import { test } from 'node:test';
import { finishOut, setChanged, shoot, skip } from '../src/core/hire.ts';
import { bytesOf, filesOf, nextOpen, order, progress, sayProgress } from '../src/core/pairs.ts';
import { away, fresh, HOUR, must, NOW, returned, shotFor, withOut } from './support/hires.mjs';

test('progress counts matched and skipped views apart', () => {
  let h = away(1, 8);
  assert.deepEqual(progress(h), { total: 8, matched: 0, skipped: 0, left: 8, changed: 0 });
  for (const v of h.views.slice(0, 5)) h = must(shoot(h, 'back', v.id, shotFor(h)));
  h = must(skip(h, h.views[5].id, 'dark', ''));
  h = must(setChanged(h, h.views[0].id, ''));
  assert.deepEqual(progress(h), { total: 8, matched: 5, skipped: 1, left: 2, changed: 1 });
  assert.equal(sayProgress(h), '5 of 8 matched, 1 skipped');
  assert.equal(sayProgress(must(finishOut(withOut(fresh(2, 1)), NOW))), '0 of 1 matched');
});

test('while collecting, progress is about pictures taken', () => {
  let h = fresh(1, 4);
  h = must(shoot(h, 'out', h.views[2].id, shotFor(h)));
  assert.equal(sayProgress(h), '1 of 4 taken');
});

test('the next open view follows the list, wraps round, and is null at the end', () => {
  let h = away(1, 3);
  const [a, b, c] = h.views.map((v) => v.id);
  assert.equal(nextOpen(h, 'back', null), a);
  assert.equal(nextOpen(h, 'back', a), b);
  h = must(shoot(h, 'back', b, shotFor(h)));
  assert.equal(nextOpen(h, 'back', a), c);
  h = must(skip(h, c, 'dark', ''));
  assert.equal(nextOpen(h, 'back', c), a);
  h = must(shoot(h, 'back', a, shotFor(h)));
  assert.equal(nextOpen(h, 'back', a), null);
  assert.equal(nextOpen(h, 'out', null), null);
});

test('storage is the sum of the files that are still there', () => {
  const h = returned(NOW, 1, 2);
  assert.equal(filesOf(h).length, 4);
  assert.equal(bytesOf(h), 1_200_000);
});

test('home lists what is out by nearest return, then open deposits, then closed', () => {
  const deposit = { minor: 100, mark: '$', places: 2 };
  const none = away(1, 1);
  const late = away(2, 1, { dueAt: NOW + 50 * HOUR });
  const soon = away(3, 1, { dueAt: NOW + 5 * HOUR });
  const open = returned(NOW, 4, 1, { deposit });
  const old = returned(NOW - 9 * HOUR, 5, 1);
  const done = returned(NOW, 6, 1);
  const walking = fresh(7, 1);
  const groups = order([old, none, open, late, done, soon, walking]);
  assert.deepEqual(
    groups.map(({ key, hires }) => [key, hires.map((h) => h.id.at(-1))]),
    [
      ['out', ['7', '3', '2', '1']],
      ['deposit', ['4']],
      ['closed', ['6', '5']],
    ],
  );
  assert.deepEqual(order([]), []);
});
