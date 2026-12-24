import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addAction,
  deleteBatch,
  deleteProduct,
  deleteSection,
  editBatch,
  moveSection,
  saveProduct,
  saveSection,
  standing,
  actionsOf,
  undoLast,
  walkOrder,
} from '../src/domain/shop.ts';
import {
  ahead,
  answeredStep,
  daysWord,
  finalDays,
  needOf,
  nextWalkDay,
  openLines,
  stageOn,
  walkOn,
} from '../src/domain/walk.ts';
import { act, at, batch, product, section, shopOf } from './kit.mjs';

const TODAY = '2026-12-24';

test('the final markdown falls in the last quarter of the markdown days', () => {
  assert.equal(finalDays(1), 1);
  assert.equal(finalDays(3), 1);
  assert.equal(finalDays(8), 2);
  assert.equal(finalDays(30), 7);
});

test('a date moves from fine to first to final and is pulled the day after it', () => {
  assert.equal(stageOn(9, 8), 'fine');
  assert.equal(stageOn(8, 8), 'first');
  assert.equal(stageOn(3, 8), 'first');
  assert.equal(stageOn(2, 8), 'final');
  assert.equal(stageOn(0, 8), 'final');
  assert.equal(stageOn(-1, 8), 'pull');
  // With one markdown day there is only one step.
  assert.equal(stageOn(1, 1), 'final');
  assert.equal(stageOn(2, 1), 'fine');
});

test('an answered step is not asked again, but a pull always is', () => {
  assert.equal(needOf('first', null), 'first');
  assert.equal(needOf('first', 'first'), 'fine');
  assert.equal(needOf('final', 'first'), 'final');
  assert.equal(needOf('final', 'final'), 'fine');
  assert.equal(needOf('first', 'final'), 'fine');
  assert.equal(needOf('pull', 'final'), 'pull');
});

test('the walk goes shelf by shelf, pulls first', () => {
  let s = shopOf();
  s = batch(s, 'r1', 'rice', '2027-01-10', 20); // 17 days: first (30-day lead)
  s = batch(s, 'm1', 'milk', '2026-12-26', 12); // 2 days: first
  s = batch(s, 'm2', 'milk', '2026-12-23', 4); // over: pull
  s = batch(s, 'y1', 'yoghurt', '2026-12-25', 6); // 1 day: final
  s = batch(s, 'y2', 'yoghurt', '2027-01-20', 6); // fine
  const w = walkOn(s, TODAY);
  assert.deepEqual(
    w.stops.map((x) => [x.section.id, x.lines.map((l) => `${l.batch.id}:${l.need}`)]),
    [
      ['Dairy', ['m2:pull', 'y1:final', 'm1:first']],
      ['Dry', ['r1:first']],
    ],
  );
  assert.deepEqual([w.pull, w.final, w.first, w.total], [1, 1, 2, 4]);
});

test('marking down or keeping the price answers the step until the next one', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  assert.equal(walkOn(s, TODAY).total, 1);
  s = act(s, 'y1', 'markdown', TODAY, 8, 30, 'first');
  assert.equal(walkOn(s, TODAY).total, 0);
  const line = openLines(s, TODAY)[0];
  assert.deepEqual([line.left, line.pct, line.stage, line.need], [8, 30, 'first', 'fine']);
  // Two days before the date the final step asks again.
  assert.equal(walkOn(s, '2026-12-28').final, 1);
  s = act(s, 'y1', 'keep', '2026-12-28', 5, 0, 'final');
  assert.equal(walkOn(s, '2026-12-30').total, 0);
  assert.equal(openLines(s, '2026-12-30')[0].pct, 30);
  assert.equal(walkOn(s, '2026-12-31').pull, 1);
});

test('a closed batch leaves the walk and the shelf', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-23', 4);
  s = batch(s, 'm2', 'milk', '2026-12-24', 4);
  s = act(s, 'm1', 'pull', TODAY, 3);
  s = act(s, 'm2', 'sold', TODAY, 0);
  assert.equal(walkOn(s, TODAY).total, 0);
  assert.equal(openLines(s, TODAY).length, 0);
  assert.equal(standing(s.batches[0], actionsOf(s, 'm1')).closed, true);
});

test('counts only go down, markdowns only go deeper, and a closed batch takes nothing more', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  s = act(s, 'y1', 'markdown', TODAY, 8, 30, 'first');
  assert.throws(() => act(s, 'y1', 'markdown', TODAY, 9, 50, 'final'), /Only 8 were left/);
  assert.throws(() => act(s, 'y1', 'markdown', TODAY, 8, 20, 'final'), /already at 30% off/);
  assert.throws(() => act(s, 'y1', 'markdown', TODAY, 0, 50, 'final'), /sold out/);
  assert.throws(() => act(s, 'y1', 'markdown', TODAY, 8, 100, 'final'), /1 to 99/);
  assert.throws(() => act(s, 'y1', 'pull', TODAY, 0), /sold out/);
  assert.throws(() => act(s, 'nope', 'sold', TODAY, 0), /gone/);
  s = act(s, 'y1', 'pull', TODAY, 8);
  assert.throws(() => act(s, 'y1', 'sold', TODAY, 0), /already closed/);
  assert.throws(
    () => editBatch(s, 'y1', { date: '2026-12-31', qty: 10, priceMinor: 90 }),
    /closed/,
  );
});

test('an entry older than the one before it is refused', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  s = act(s, 'y1', 'keep', TODAY, 10, 0, 'first');
  assert.throws(
    () =>
      addAction(s, {
        id: 'early',
        batchId: 'y1',
        kind: 'sold',
        day: '2026-12-20',
        at: at('2026-12-20'),
        left: 0,
        pct: 0,
        step: null,
      }),
    /clock/,
  );
});

test('only the latest entry can be undone, and undoing a close reopens the batch', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  s = act(s, 'y1', 'markdown', TODAY, 8, 30, 'first');
  s = act(s, 'y1', 'pull', '2026-12-31', 2);
  s = undoLast(s, 'y1');
  const st = standing(s.batches[0], actionsOf(s, 'y1'));
  assert.deepEqual([st.closed, st.left, st.pct], [false, 8, 30]);
  s = undoLast(undoLast(undoLast(s, 'y1'), 'y1'), 'y1');
  assert.equal(s.actions.length, 0);
});

test('a batch can be corrected while open, but not below a later count', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  s = act(s, 'y1', 'keep', TODAY, 8, 0, 'first');
  assert.throws(
    () => editBatch(s, 'y1', { date: '2026-12-30', qty: 7, priceMinor: 90 }),
    /8 were counted/,
  );
  assert.throws(() => editBatch(s, 'y1', { date: '2026-02-30', qty: 9, priceMinor: 90 }), /date/);
  s = editBatch(s, 'y1', { date: '2027-01-02', qty: 9, priceMinor: null });
  assert.deepEqual(
    [s.batches[0].date, s.batches[0].qty, s.batches[0].priceMinor],
    ['2027-01-02', 9, null],
  );
  s = deleteBatch(s, 'y1');
  assert.deepEqual([s.batches.length, s.actions.length], [0, 0]);
});

test('batches need a live product, a real date and at least one unit', () => {
  let s = shopOf();
  assert.throws(() => batch(s, 'x', 'ghost', '2026-12-30', 1), /Choose a product/);
  assert.throws(() => batch(s, 'x', 'milk', '2026-12-32', 1), /date/);
  assert.throws(() => batch(s, 'x', 'milk', '2026-12-30', 0), /Units/);
  assert.throws(() => batch(s, 'x', 'milk', '2026-12-30', 1.5), /Units/);
  s = saveProduct(s, product('milk', 'Dairy', 3, 120, { retired: true }));
  assert.throws(() => batch(s, 'x', 'milk', '2026-12-30', 1), /retired/);
  s = batch(s, 'x', 'rice', '2027-03-01', 5);
  assert.throws(() => batch(s, 'x', 'rice', '2027-03-01', 5), /already saved/);
});

test('names are trimmed, unique without regard to case, and limited', () => {
  let s = shopOf();
  assert.throws(() => saveSection(s, section(' dairy ', 9, { id: 'other' })), /already a section/);
  assert.throws(() => saveSection(s, section('   ', 9, { id: 'other' })), /name/);
  assert.throws(
    () => saveProduct(s, product('MILK', 'Dairy', 3, null, { id: 'other' })),
    /already a product/,
  );
  assert.throws(() => saveProduct(s, product('tea', 'Nowhere', 3)), /Choose a section/);
  assert.throws(() => saveProduct(s, product('tea', 'Dry', 0)), /Markdown days/);
  assert.throws(() => saveProduct(s, product('tea', 'Dry', 3, -1)), /price/);
  s = saveProduct(s, product('tea', 'Dry', 60, 250, { name: '  Green   tea ' }));
  assert.equal(s.products.at(-1).name, 'Green tea');
});

test('sections and products in use are retired, not deleted', () => {
  let s = shopOf();
  s = batch(s, 'm1', 'milk', '2026-12-30', 2);
  assert.throws(() => deleteProduct(s, 'milk'), /Retire it/);
  assert.throws(() => deleteSection(s, 'Dairy'), /Retire it/);
  assert.throws(() => saveSection(s, section('Dairy', 1, { retired: true })), /first/);
  s = deleteProduct(s, 'rice');
  s = deleteSection(s, 'Dry');
  assert.deepEqual(
    s.sections.map((x) => x.id),
    ['Dairy'],
  );
});

test('sections can be moved along the walk', () => {
  let s = shopOf();
  s = saveSection(s, section('Counter', 3));
  s = moveSection(s, 'Counter', -1);
  assert.deepEqual(
    walkOrder(s).map((x) => x.id),
    ['Dairy', 'Counter', 'Dry'],
  );
  s = moveSection(s, 'Dairy', 1);
  assert.deepEqual(
    walkOrder(s).map((x) => x.id),
    ['Counter', 'Dairy', 'Dry'],
  );
  assert.equal(moveSection(s, 'Counter', -1), s);
  assert.equal(moveSection(s, 'Dry', 1), s);
});

test('the shelf chart counts units left by the week of their date', () => {
  let s = shopOf();
  s = batch(s, 'm0', 'milk', '2026-12-22', 3);
  s = batch(s, 'm1', 'milk', '2026-12-24', 5);
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  s = batch(s, 'r1', 'rice', '2026-12-31', 7);
  s = batch(s, 'r2', 'rice', '2027-06-01', 40);
  s = act(s, 'y1', 'markdown', TODAY, 6, 30, 'first');
  const a = ahead(openLines(s, TODAY), TODAY);
  assert.deepEqual([a.overdue.units, a.overdue.batches], [3, 1]);
  assert.deepEqual(
    a.weeks.map((w) => w.units),
    [11, 7, 0, 0, 0, 0],
  );
  assert.equal(a.weeks[1].from, '2026-12-31');
  assert.equal(a.later, 40);
});

test('days are worded for a shelf label', () => {
  assert.deepEqual([3, 1, 0, -1, -4].map(daysWord), [
    '3 days left',
    '1 day left',
    'Last day',
    '1 day over',
    '4 days over',
  ]);
});

test('the next day with jobs is found ahead', () => {
  let s = shopOf();
  assert.equal(nextWalkDay(s, TODAY, 7), null);
  s = batch(s, 'm1', 'milk', '2026-12-30', 5);
  const next = nextWalkDay(s, TODAY, 7);
  assert.deepEqual([next.day, next.walk.first], ['2026-12-27', 1]);
  assert.equal(nextWalkDay(s, TODAY, 3), null);
});

test('a corrected date drops answers that were given too early for it', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-25', 10);
  s = act(s, 'y1', 'keep', TODAY, 10, 0, 'final');
  assert.equal(walkOn(s, TODAY).total, 0);
  // The pack really said 25 March: both steps come back when their days do.
  s = editBatch(s, 'y1', { date: '2027-03-25', qty: 10, priceMinor: 90 });
  assert.equal(walkOn(s, '2027-03-17').first, 1);
  assert.equal(walkOn(s, '2027-03-23').final, 1);
  assert.equal(answeredStep('2026-12-25', 8, [TODAY]), 'final');
  assert.equal(answeredStep('2026-12-30', 8, [TODAY]), 'first');
  assert.equal(answeredStep('2027-03-25', 8, [TODAY]), null);
  assert.equal(answeredStep('2026-12-30', 8, [TODAY, '2026-12-29']), 'final');
});

test('marking down again at the same per cent is refused: keep the price instead', () => {
  let s = shopOf();
  s = batch(s, 'y1', 'yoghurt', '2026-12-30', 10);
  s = act(s, 'y1', 'markdown', TODAY, 8, 50, 'first');
  assert.throws(() => act(s, 'y1', 'markdown', '2026-12-29', 6, 50, 'final'), /already at 50% off/);
  s = act(s, 'y1', 'keep', '2026-12-29', 6, 0, 'final');
  assert.equal(walkOn(s, '2026-12-30').total, 0);
});

test('a product cannot be live in a retired section', () => {
  let s = shopOf();
  s = saveProduct(s, product('rice', 'Dry', 30, null, { retired: true }));
  s = saveSection(s, section('Dry', 2, { retired: true }));
  assert.throws(() => saveProduct(s, product('rice', 'Dry', 30)), /section is retired/);
  s = saveProduct(s, product('rice', 'Dairy', 30));
  assert.equal(s.products.find((x) => x.id === 'rice').sectionId, 'Dairy');
});
