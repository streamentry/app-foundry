import test from 'node:test';
import assert from 'node:assert/strict';
import { at, head, lawn, part, picture, TODAY } from './support/lawn.mjs';
import {
  addHead,
  addStation,
  addView,
  EMPTY_YARD,
  editHead,
  editStation,
  editView,
  LIMITS,
  logRepair,
  mark,
  moveFlag,
  nextNumber,
  Refusal,
  removeHead,
  removePart,
  removeRepair,
  removeStation,
  removeView,
  savePart,
  unmark,
} from '../src/yard/change.ts';
import { checkYard } from '../src/yard/check.ts';
import { face, STATION_COLORS } from '../src/yard/face.ts';
import { flagLine, partLine } from '../src/yard/say.ts';

const refuses = (work, code) =>
  assert.throws(work, (e) => e instanceof Refusal && e.code === code, code);
const repair = (over = {}) => ({
  id: 'r1',
  on: TODAY,
  about: { kind: 'head', id: 'h1' },
  did: 'New nozzle',
  part: 'MP1000',
  cost: 899,
  ...over,
});

test('every change leaves the old yard alone and gives a yard that passes the full check', () => {
  const before = lawn();
  const copy = structuredClone(before);
  const steps = [
    (y) => moveFlag(y, 'h1', at('back', 1, 2)),
    (y) => mark(y, 'h1', { what: 'leaking', since: TODAY, note: '' }),
    (y) => logRepair(y, repair(), true),
    (y) => removeStation(y, 's1'),
    (y) => removeView(y, 'front'),
    (y) => removePart(y, 'p1'),
  ];
  let y = before;
  for (const step of steps) {
    y = step(y);
    assert.deepEqual(checkYard(JSON.parse(JSON.stringify(y))), y);
  }
  assert.deepEqual(before, copy);
});

test('station numbers are 1 to 99 and never double', () => {
  const y = lawn();
  refuses(() => addStation(y, { id: 'x', no: 3, addedOn: TODAY }), 'number_taken');
  refuses(() => editStation(y, 's1', { no: 2 }), 'number_taken');
  assert.equal(editStation(y, 's1', { no: 1 }).stations[0].no, 1);
  for (const no of [0, 100, 1.5, Number.NaN, -1])
    refuses(() => addStation(y, { id: 'x', no, addedOn: TODAY }), 'bad_number');
  assert.equal(nextNumber(y), 4);
  assert.equal(nextNumber(removeStation(y, 's2')), 2);
  assert.equal(nextNumber(EMPTY_YARD), 1);
});

test('stations stay in the order of their numbers', () => {
  const y = addStation(editStation(lawn(), 's1', { no: 12 }), { id: 's9', no: 9, addedOn: TODAY });
  assert.deepEqual(
    y.stations.map((s) => s.no),
    [2, 3, 9, 12],
  );
});

test('a flag needs a station and a view that exist, and a spot inside the picture', () => {
  const y = lawn();
  refuses(() => addHead(y, head('n', 'nope', at('front', 1, 1))), 'gone');
  refuses(() => addHead(y, head('n', 's1', at('nope', 1, 1))), 'gone');
  refuses(() => addHead(y, head('h1', 's1', at('front', 1, 1))), 'double_id');
  for (const [u, v] of [
    [-1, 0],
    [0, 10_001],
    [0.5, 0],
    [Number.NaN, 0],
  ])
    refuses(() => addHead(y, head('n', 's1', at('front', u, v))), 'bad_spot');
  refuses(() => moveFlag(y, 'nope', at('front', 1, 1)), 'gone');
  refuses(() => editHead(y, 'h1', { station: 'nope' }), 'gone');
});

test('a removed view takes its heads along, keeps the history, and only unpins buried parts', () => {
  let y = logRepair(lawn(), repair(), false);
  y = removeView(y, 'front');
  assert.deepEqual(
    y.heads.map((h) => h.id),
    ['h3'],
  );
  assert.equal(y.parts[0].at, null);
  assert.equal(y.parts[0].first.from, 'garage corner');
  assert.deepEqual(y.repairs[0].about, { kind: 'station', id: 's1' });
});

test('a removed head leaves its repairs with the station; a removed part takes its own along', () => {
  let y = logRepair(lawn(), repair(), false);
  y = logRepair(y, repair({ id: 'r2', about: { kind: 'part', id: 'p1' } }), false);
  y = removeHead(y, 'h1');
  assert.deepEqual(y.repairs.find((r) => r.id === 'r1').about, { kind: 'station', id: 's1' });
  y = removePart(y, 'p1');
  assert.deepEqual(
    y.repairs.map((r) => r.id),
    ['r1'],
  );
});

test('a removed station takes heads and repairs along and is taken off the valve boxes', () => {
  let y = logRepair(lawn(), repair({ about: { kind: 'station', id: 's1' } }), false);
  y = logRepair(y, repair({ id: 'r2', about: { kind: 'head', id: 'h4' } }), false);
  y = removeStation(y, 's1');
  assert.deepEqual(
    y.heads.map((h) => h.id),
    ['h4'],
  );
  assert.deepEqual(y.parts[0].serves, ['s2']);
  assert.deepEqual(
    y.repairs.map((r) => r.id),
    ['r2'],
  );
});

test('a problem stays until it is fixed or taken off, and the repair remembers it', () => {
  let y = mark(lawn(), 'h1', { what: 'leaking', since: TODAY, note: 'at the base' });
  assert.equal(y.heads[0].trouble.what, 'leaking');
  const fixed = logRepair(y, repair(), true);
  assert.equal(fixed.heads[0].trouble, null);
  assert.equal(fixed.repairs[0].closed, 'leaking');
  const noted = logRepair(y, repair(), false);
  assert.equal(noted.heads[0].trouble.what, 'leaking');
  assert.equal(noted.repairs[0].closed, null);
  assert.equal(unmark(y, 'h1').heads[0].trouble, null);
  y = mark(y, 'p1', { what: 'stuck', since: TODAY, note: '' });
  assert.equal(y.parts[0].trouble.what, 'stuck');
  refuses(() => mark(y, 'h1', { what: 'stuck', since: TODAY, note: '' }), 'bad_trouble');
  refuses(() => mark(y, 'p1', { what: 'tilted', since: TODAY, note: '' }), 'bad_trouble');
});

test('a repair says what was done, on a real day, about something that exists', () => {
  const y = lawn();
  refuses(() => logRepair(y, repair({ did: '  ' }), false), 'nothing_said');
  refuses(() => logRepair(y, repair({ on: '2027-02-30' }), false), 'bad_day');
  refuses(() => logRepair(y, repair({ about: { kind: 'head', id: 'x' } }), false), 'gone');
  refuses(() => logRepair(y, repair({ cost: 1.5 }), false), 'bad_cost');
  refuses(() => logRepair(y, repair({ cost: -1 }), false), 'bad_cost');
  assert.equal(removeRepair(logRepair(y, repair(), false), 'r1').repairs.length, 0);
});

test('a part keeps what was measured and refuses what is no length', () => {
  const y = lawn();
  refuses(() => savePart(y, part('p2', { depth: 1.5 })), 'bad_length');
  refuses(() => savePart(y, part('p2', { first: { from: ' ', length: 80 } })), 'nothing_said');
  refuses(() => savePart(y, part('p2', { serves: ['nope'] })), 'gone');
  refuses(() => savePart(y, part('h1')), 'double_id');
  const again = savePart(y, { ...y.parts[0], note: 'under the ivy' });
  assert.equal(again.parts.length, 1);
  assert.equal(again.parts[0].note, 'under the ivy');
});

test('limits hold, and long words are cut before they are stored', () => {
  let y = EMPTY_YARD;
  for (let i = 0; i < LIMITS.views; i += 1)
    y = addView(y, { id: `v${i}`, name: `View ${i}`, picture: null, addedOn: TODAY });
  refuses(() => addView(y, { id: 'x', name: 'More', picture: null, addedOn: TODAY }), 'full');
  refuses(() => editView(y, 'v0', { name: '   ' }), 'nothing_said');
  assert.equal(editView(y, 'v0', { name: 'a'.repeat(500) }).views[0].name.length, LIMITS.name);
  assert.equal(editView(y, 'v0', { name: ' Side  strip ' }).views[0].name, 'Side strip');
});

test('cutting a long name never leaves half a character', () => {
  const y = editView(lawn(), 'front', { name: '🌿'.repeat(LIMITS.name) });
  assert.doesNotMatch(y.views[0].name, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
});

test('swapping the picture keeps the flags where they were', () => {
  const y = editView(lawn(), 'front', { picture: picture('ffff0000-new.jpg', 1000, 2000) });
  assert.deepEqual(y.heads[0].at, at('front', 2000, 7000));
});

test('a flag is read as one sentence', () => {
  let y = mark(lawn(), 'h4', { what: 'leaking', since: TODAY, note: '' });
  assert.equal(flagLine(y, y.heads[3]), 'Station 3, rotor, Front yard, leaking');
  assert.equal(flagLine(y, y.heads[2]), 'Station 1, head, Back yard');
  assert.equal(partLine(y, y.parts[0]), 'Box by the maple, valve box, Front yard');
  y = savePart(y, part('p2', { part: 'shutoff' }));
  assert.equal(partLine(y, y.parts[1]), 'Main shut-off, not on a picture');
});

test('the first forty stations all look different', () => {
  const seen = new Set();
  for (let no = 1; no <= 40; no += 1) {
    const f = face(no);
    seen.add(`${f.color}-${f.shape}`);
  }
  assert.equal(seen.size, 40);
  assert.ok(face(99).color < STATION_COLORS.length);
});
