import test from 'node:test';
import assert from 'node:assert/strict';
import { lawn, TODAY } from './support/lawn.mjs';
import { mark, removeHead } from '../src/yard/change.ts';
import { checkYard } from '../src/yard/check.ts';
import {
  beginWalk,
  finishWalk,
  hollow,
  seen,
  setKind,
  showView,
  tap,
  undo,
} from '../src/yard/walk.ts';

const begin = (station = 's2') => beginWalk(lawn(), station, 'front');

test('one tap drops one flag of the station, with the kind that is set', () => {
  let s = begin();
  s = tap(s, { u: 100, v: 200 }, null, 'n1', TODAY);
  s = { ...s, walk: setKind(s.walk, 'rotor') };
  s = tap(s, { u: 300, v: 200 }, null, 'n2', TODAY);
  const mine = s.yard.heads.filter((h) => h.station === 's2');
  assert.deepEqual(
    mine.map((h) => [h.id, h.head, h.at.view, h.at.u]),
    [
      ['n1', null, 'front', 100],
      ['n2', 'rotor', 'front', 300],
    ],
  );
  assert.equal(seen(s.walk).length, 2);
  assert.deepEqual(checkYard(s.yard), s.yard);
});

test('undo takes back the last tap only, and nothing when there is none', () => {
  let s = tap(begin(), { u: 1, v: 1 }, null, 'n1', TODAY);
  s = tap(s, { u: 2, v: 2 }, null, 'n2', TODAY);
  s = undo(s);
  assert.ok(s.yard.heads.some((h) => h.id === 'n1'));
  assert.ok(!s.yard.heads.some((h) => h.id === 'n2'));
  s = undo(undo(undo(s)));
  assert.equal(s.yard.heads.length, lawn().heads.length);
  assert.deepEqual(s.walk.steps, []);
});

test('on a second walk the old flags are hollow until tapped, on every view', () => {
  let s = begin('s1');
  assert.deepEqual(
    hollow(s).map((h) => h.id),
    ['h1', 'h2', 'h3'],
  );
  s = tap(s, { u: 2000, v: 7000 }, 'h1', 'unused', TODAY);
  assert.equal(s.yard.heads.length, 4, 'no second flag on the same head');
  s = tap(s, { u: 2000, v: 7000 }, 'h1', 'unused', TODAY);
  assert.equal(s.walk.steps.length, 1, 'seen once is enough');
  s = { ...s, walk: showView(s.walk, 'back') };
  s = tap(s, { u: 5000, v: 5000 }, 'h3', 'unused', TODAY);
  assert.deepEqual(
    hollow(s).map((h) => h.id),
    ['h2'],
  );
  assert.deepEqual(hollow(undo(s)).length, 2);
});

test('a flag of another station under the finger does not swallow the tap', () => {
  const s = tap(begin('s2'), { u: 2000, v: 7000 }, 'h1', 'n1', TODAY);
  assert.equal(s.yard.heads.at(-1).id, 'n1');
  assert.equal(s.yard.heads.at(-1).station, 's2');
});

test('finishing dates the station and marks missing heads only when asked, never over a known problem', () => {
  let s = begin('s1');
  s = { ...s, yard: mark(s.yard, 'h2', { what: 'leaking', since: '2027-03-01', note: '' }) };
  s = tap(s, { u: 2000, v: 7000 }, 'h1', 'x', TODAY);
  const kept = finishWalk(s, TODAY, false);
  assert.equal(kept.stations[0].walkedOn, TODAY);
  assert.equal(kept.heads.find((h) => h.id === 'h3').trouble, null);
  const marked = finishWalk(s, TODAY, true);
  assert.deepEqual(marked.heads.find((h) => h.id === 'h3').trouble, {
    what: 'notup',
    since: TODAY,
    note: '',
  });
  assert.equal(marked.heads.find((h) => h.id === 'h2').trouble.what, 'leaking');
  assert.equal(marked.heads.find((h) => h.id === 'h1').trouble, null);
});

test('a flag deleted in the middle of a walk does not break undo or the count', () => {
  let s = tap(begin(), { u: 1, v: 1 }, null, 'n1', TODAY);
  s = { ...s, yard: removeHead(s.yard, 'n1') };
  assert.doesNotThrow(() => undo(s));
  assert.equal(finishWalk(s, TODAY, true).stations[1].walkedOn, TODAY);
});
