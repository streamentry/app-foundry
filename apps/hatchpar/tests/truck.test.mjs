import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addItem, binLeftover, binned, closeDay, editPlan, mend, moreNeeded, removeDay, resetHave, setAllDone, spoiled, removeItem, removePitch, savePitch, setCushion, setDone, setHave, setMake, startPlan, updateItem } from '../src/domain/truck.ts';
import { backupText, parseBackup } from '../src/domain/backup.ts';
import { carry } from '../src/domain/demand.ts';
import { item, market, serve, truckOf } from './kit.mjs';

const plan = { id: 'p', date: '2026-06-10', pitchId: 'market', expected: 200, start: 660, end: 900 };
const open = (t, extra = {}) => startPlan(t, { ...plan, ...extra }, 0);
const only = (t) => t.days.at(-1).lines[0];

test('a plan starts with a line per item, carry-over filled in', () => {
  let t = serve(truckOf(item('a', { guess: 10000 })), '2026-06-09', { outs: { a: { left: 2000, kept: true } } });
  t = open(t);
  assert.equal(only(t).have, 2000);
  assert.equal(only(t).make, 14000);
});
test('only one plan is open, and an empty menu or bad plan is refused', () => {
  const t = open(truckOf(item('a')));
  assert.throws(() => open(t, { id: 'q' }), RangeError);
  assert.throws(() => open(truckOf()), RangeError);
  for (const bad of [{ expected: 0 }, { expected: 1.5 }, { pitchId: 'x' }, { date: '2026-02-30' }, { start: 700, end: 700 }]) assert.throws(() => open(truckOf(item('a')), bad), RangeError, JSON.stringify(bad));
});
test('changing the count on hand moves the suggestion but not a number the owner set', () => {
  let t = open(truckOf(item('a')));
  t = setHave(t, 'p', 'a', 3000, 0);
  assert.equal(only(t).make, 7000);
  t = setMake(t, 'p', 'a', 5000);
  t = setHave(t, 'p', 'a', 1000, 0);
  assert.deepEqual([only(t).make, only(t).suggested, only(t).custom], [5000, 9000, true]);
  t = setMake(t, 'p', 'a', null);
  assert.deepEqual([only(t).make, only(t).custom], [9000, false]);
});
test('a finished pan keeps the amount that was made', () => {
  let t = setDone(open(truckOf(item('a'))), 'p', 'a', true);
  t = editPlan(t, 'p', { ...plan, expected: 400 }, 0);
  assert.deepEqual([only(t).make, only(t).suggested], [10000, 20000]);
});
test('editing the plan, the cushion or an item updates what is still to make', () => {
  let t = open(truckOf(item('a')));
  t = editPlan(t, 'p', { ...plan, expected: 300 }, 0);
  assert.equal(only(t).make, 15000);
  t = setCushion(t, 20);
  assert.equal(only(t).make, 18000);
  t = updateItem(t, { ...t.items[0], name: 'Rice', batch: 4000 }, 0);
  assert.deepEqual([only(t).name, only(t).make], ['Rice', 16000]);
  t = addItem(t, item('b'), 0);
  assert.deepEqual(t.days.at(-1).lines.map((l) => l.itemId), ['a', 'b']);
  t = removeItem(t, 'a');
  assert.deepEqual(t.days.at(-1).lines.map((l) => l.itemId), ['b']);
});
test('moving a plan to another date rechecks what still keeps', () => {
  let t = serve(truckOf(item('a', { guess: 10000 })), '2026-06-09', { outs: { a: { left: 2000, kept: true } } });
  t = open(t);
  t = editPlan(t, 'p', { ...plan, date: '2026-06-12' }, 0);
  assert.equal(only(t).have, 0);
  t = setHave(t, 'p', 'a', 1000, 0);
  t = editPlan(t, 'p', { ...plan, date: '2026-06-13' }, 0);
  assert.equal(only(t).have, 1000, 'a number the owner typed stays');
});
test('closing refuses results that cannot be true', () => {
  const t = setDone(open(truckOf(item('a'))), 'p', 'a', true);
  const close = (o, actual = 100) => closeDay(t, 'p', { actual, end: 900, made: [], outs: { a: { left: 0, soldAt: null, kept: false, ...o } } }, 1, 0);
  for (const bad of [{ left: 10001 }, { left: -1 }, { left: 1.5 }, { soldAt: 600 }, { soldAt: 901 }, { soldAt: 700, left: 5 }]) assert.throws(() => close(bad), RangeError, JSON.stringify(bad));
  for (const actual of [0, -1, 1.5]) assert.throws(() => close({}, actual), RangeError);
  assert.throws(() => closeDay(t, 'p', { actual: 100, end: 900, made: [], outs: {} }, 1, 0), RangeError);
  assert.equal(close({ left: 4000, kept: true }).days[0].closedAt, 1);
});
test('a closed day can be corrected, keeping when it was closed', () => {
  const t = serve(truckOf(item('a')), '2026-06-01', { outs: { a: { left: 1000 } } });
  const id = t.days[0].id;
  const fixed = closeDay(t, id, { actual: 120, end: 900, made: [], outs: { a: { left: 2000, soldAt: null, kept: false } } }, 99, 0);
  assert.deepEqual([fixed.days[0].actual, fixed.days[0].lines[0].out.left, fixed.days[0].closedAt], [120, 2000, t.days[0].closedAt]);
});
test('a unit is fixed once a closed day used it', () => {
  const t = serve(truckOf(item('a')), '2026-06-01');
  assert.throws(() => updateItem(t, { ...t.items[0], unit: 'lb' }, 0), RangeError);
  assert.equal(updateItem(truckOf(item('a')), item('a', { unit: 'lb' }), 0).items[0].unit, 'lb');
});
test('deleting an item or pitch leaves finished days readable', () => {
  let t = serve(truckOf(item('a')), '2026-06-01');
  t = removePitch(removeItem(t, 'a'), 'market');
  assert.equal(t.days[0].lines[0].name, 'a');
  assert.equal(t.days[0].pitchName, 'Canal Market');
  assert.equal(removeDay(t, t.days[0].id, 0).days.length, 0);
});
test('the pitch of an open plan cannot be deleted', () => {
  assert.throws(() => removePitch(open(truckOf(item('a'))), 'market'), RangeError);
});
test('names are trimmed, required and not repeated', () => {
  const t = truckOf(item('a', { name: 'Rice' }));
  assert.throws(() => addItem(t, item('b', { name: ' rice ' }), 0), RangeError);
  assert.throws(() => addItem(t, item('b', { name: '  ' }), 0), RangeError);
  assert.throws(() => savePitch(t, { ...market, id: 'z', name: 'canal market' }, 0), RangeError);
});
test('binned adds up by item and leaves out what was kept', () => {
  let t = truckOf(item('a'), item('b'));
  t = serve(t, '2026-06-01', { outs: { a: { left: 1000 }, b: { left: 2000, kept: true } } });
  t = serve(t, '2026-06-02', { outs: { a: { left: 500 } } });
  assert.deepEqual(binned(t, '2026-06-01'), [{ itemId: 'a', name: 'a', unit: 'kg', milli: 1500, days: 2 }]);
  assert.deepEqual(binned(t, '2026-06-03'), []);
});
test('nothing is changed in place', () => {
  const t = truckOf(item('a'));
  const before = JSON.stringify(t);
  setDone(open(t), 'p', 'a', true);
  assert.equal(JSON.stringify(t), before);
});

/** One service where nothing new was made: only what was carried over. */
const useUp = (t, date, left) => {
  const next = setMake(startPlan(t, { ...plan, id: date, date }, 0), date, 'a', 0);
  return closeDay(next, date, { actual: 100, end: 900, made: [], outs: { a: { left, soldAt: null, kept: true } } }, Date.parse(date), 0);
};
test('leftovers keep their first date however often they are carried over', () => {
  let t = serve(truckOf(item('a', { guess: 10000 })), '2026-06-01', { outs: { a: { left: 6000, kept: true } } });
  t = useUp(t, '2026-06-02', 4000);
  assert.deepEqual(carry(t, t.items[0], '2026-06-03'), { milli: 4000, from: '2026-06-01', late: true });
  assert.equal(only(open(t, { date: '2026-06-03' })).have, 0);
});
test('old and new mixed count as old unless the owner says the old is gone', () => {
  const start = serve(truckOf(item('a', { guess: 10000 })), '2026-06-01', { outs: { a: { left: 2000, kept: true } } });
  const mixed = (old) => serve(start, '2026-06-02', { outs: { a: { left: 1000, kept: true, ...(old === undefined ? {} : { old }) } } });
  assert.equal(carry(mixed(), start.items[0], '2026-06-03').from, '2026-06-01');
  assert.equal(carry(mixed(true), start.items[0], '2026-06-03').late, true);
  assert.deepEqual(carry(mixed(false), start.items[0], '2026-06-03'), { milli: 1000, from: '2026-06-02', late: false });
});
test('correcting or deleting a finished day updates the open list', () => {
  let t = serve(truckOf(item('a', { guess: 10000 })), '2026-06-09', { outs: { a: { left: 3000, kept: true } } });
  const id = t.days[0].id;
  t = open(t);
  assert.deepEqual([only(t).have, only(t).make], [3000, 11000]);
  const fixed = closeDay(t, id, { actual: 50, end: 900, made: [], outs: { a: { left: 3000, soldAt: null, kept: false } } }, 1, 0);
  assert.deepEqual([only(fixed).have, only(fixed).make], [0, 28000]);
  const gone = removeDay(t, id, 0);
  assert.deepEqual([only(gone).have, only(gone).make], [0, 20000]);
});
test('an item nobody took still gets one batch, so it can recover', () => {
  let t = serve(truckOf(item('a', { guess: 10000 })), '2026-06-01', { outs: { a: { left: 10000 } } });
  assert.equal(only(open(t)).make, 1000);
  t = serve(t, '2026-06-02', { outs: { a: { soldAt: 780 } } });
  assert.ok(only(open(t)).make > 1000);
});
test('more customers after a pan is made leaves more to make', () => {
  let t = setDone(open(truckOf(item('a'))), 'p', 'a', true);
  assert.equal(moreNeeded(only(t)), 0);
  t = editPlan(t, 'p', { ...plan, expected: 400 }, 0);
  assert.equal(moreNeeded(only(t)), 10000);
  t = setMake(t, 'p', 'a', 12000);
  assert.equal(moreNeeded(only(t)), 0, 'the owner decided');
});
test('a pan with nothing to make is never ticked', () => {
  let t = setAllDone(setHave(open(truckOf(item('a'))), 'p', 'a', 10000, 0), 'p');
  assert.deepEqual([only(t).make, only(t).done], [0, false]);
  t = setHave(t, 'p', 'a', 0, 0);
  assert.equal(only(t).make, 10000);
  assert.equal(only(setMake(setDone(t, 'p', 'a', true), 'p', 'a', 0)).done, false);
});
test('a typed count can go back to what was kept', () => {
  let t = serve(truckOf(item('a', { guess: 10000 })), '2026-06-09', { outs: { a: { left: 3000, kept: true } } });
  t = setHave(open(t), 'p', 'a', 500, 0);
  assert.deepEqual([only(t).have, only(t).haveFrom], [500, '2026-06-09']);
  t = resetHave(t, 'p', 'a', 0);
  assert.deepEqual([only(t).have, only(t).counted], [3000, false]);
});
test('leftovers past their limit can be recorded as binned', () => {
  let t = serve(truckOf(item('a')), '2026-06-01', { outs: { a: { left: 3000, kept: true } } });
  t = binLeftover(open(t), 'a', '2026-06-10', 0);
  assert.equal(carry(t, t.items[0], '2026-06-10'), null);
  assert.equal(binned(t, '2026-06-01')[0].milli, 3000);
});
test('an early finish and a forgotten tick can be corrected', () => {
  const t = open(truckOf(item('a')));
  const c = closeDay(t, 'p', { actual: 100, end: 780, made: ['a'], outs: { a: { left: 0, soldAt: 780, kept: false } } }, 1, 0).days[0];
  assert.deepEqual([c.end, c.lines[0].done], [780, true]);
  assert.throws(() => closeDay(t, 'p', { actual: 100, end: 780, made: ['a'], outs: { a: { left: 0, soldAt: 800, kept: false } } }, 1, 0), RangeError);
});
test('an open plan whose pitch or item could not be read is mended, and its backup restores', () => {
  const t = open(truckOf(item('a'), item('b')));
  const hurt = mend({ ...t, pitches: [], items: t.items.slice(1) });
  assert.deepEqual([hurt.pitches.map((p) => p.name), hurt.days[0].lines.map((l) => l.itemId)], [['Canal Market'], ['b']]);
  assert.deepEqual(parseBackup(backupText(hurt, new Date(0))), hurt);
  assert.equal(mend(t), t, 'healthy data is left alone');
});

test('"all fresh" is not believed when more is left than was made', () => {
  let t = serve(truckOf(item('a', { guess: 10000, batch: 2000 })), '2026-06-01', { outs: { a: { left: 6000, kept: true } } });
  t = setDone(setMake(open(t, { date: '2026-06-02' }), 'p', 'a', 2000), 'p', 'a', true);
  const end = (left) => closeDay(t, 'p', { actual: 100, end: 900, made: [], outs: { a: { left, soldAt: null, kept: true, old: false } } }, 1, 0).days.at(-1).lines[0].out.from;
  assert.deepEqual([end(5000), end(2000)], ['2026-06-01', '2026-06-02']);
});
test('leftovers past the limit stay on the question list until used or binned', () => {
  const t = open(serve(truckOf(item('a', { guess: 10000 })), '2026-06-01', { outs: { a: { left: 3000, kept: true } } }));
  const names = (x, today) => spoiled(x, x.days.at(-1), today).map((s) => [s.line.itemId, s.lateNow]);
  assert.deepEqual(names(t, '2026-06-10'), [['a', true]]);
  assert.deepEqual(names(t, '2026-06-02'), [['a', false]], 'still good today, past the limit by the plan');
  assert.deepEqual(names(setHave(t, 'p', 'a', 0, 0), '2026-06-10'), [['a', true]], 'counting none does not answer it');
  assert.deepEqual(names(setHave(t, 'p', 'a', 3000, 0), '2026-06-10'), []);
  assert.deepEqual(names(binLeftover(t, 'a', '2026-06-10', 0), '2026-06-10'), []);
});
