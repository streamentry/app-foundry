import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { hba1c, ldl, res } from './fixtures.mjs';

test('band: within, above and below the range the user entered (ends inclusive)', () => {
  assert.equal(d.bandOf(hba1c, res('a', 't1', '2026-01-01', 40)), 'within');
  assert.equal(d.bandOf(hba1c, res('a', 't1', '2026-01-01', 57)), 'within');
  assert.equal(d.bandOf(hba1c, res('a', 't1', '2026-01-01', 58)), 'above');
  assert.equal(d.bandOf(hba1c, res('a', 't1', '2026-01-01', 39)), 'below');
});

test('band: one-sided ranges and no range', () => {
  assert.equal(d.bandOf({ ...hba1c, high: null }, res('a', 't1', '2026-01-01', 900)), 'within');
  assert.equal(d.bandOf({ ...hba1c, high: null }, res('a', 't1', '2026-01-01', 39)), 'below');
  assert.equal(d.bandOf({ ...hba1c, low: null }, res('a', 't1', '2026-01-01', 0)), 'within');
  assert.equal(d.bandOf({ ...hba1c, low: null }, res('a', 't1', '2026-01-01', 58)), 'above');
  assert.equal(d.bandOf(ldl, res('a', 't2', '2026-01-01', 100)), 'noRange');
});

test('band: a result in another unit is never compared with the range', () => {
  assert.equal(d.bandOf(hba1c, res('a', 't1', '2026-01-01', 99, { unit: 'mmol/mol' })), 'noRange');
});

test('the words never say abnormal, normal or risk', () => {
  for (const label of Object.values(d.BAND_LABELS)) assert.doesNotMatch(label, /abnormal|normal|risk|danger|alarm/i);
  assert.equal(d.BAND_LABELS.above, 'Above your range');
});

test('change from the previous result: delta, basis points and direction', () => {
  const c = d.changeFrom({ mantissa: 57, unit: '%' }, { mantissa: 54, unit: '%' });
  assert.deepEqual(c, { delta: -3, bps: -526, direction: 'down' });
  assert.equal(d.changeFrom({ mantissa: 54, unit: '%' }, { mantissa: 57, unit: '%' })?.direction, 'up');
  assert.equal(d.changeFrom({ mantissa: 54, unit: '%' }, { mantissa: 54, unit: '%' })?.direction, 'same');
});

test('change is absent without a previous result, across a unit change, and has no percent from zero', () => {
  assert.equal(d.changeFrom(undefined, { mantissa: 54, unit: '%' }), null);
  assert.equal(d.changeFrom({ mantissa: 54, unit: 'mg/dL' }, { mantissa: 3, unit: '%' }), null);
  assert.deepEqual(d.changeFrom({ mantissa: 0, unit: '%' }, { mantissa: 5, unit: '%' }), { delta: 5, bps: null, direction: 'up' });
});

test('annotate sorts oldest first, ties by id, and marks the unit change', () => {
  const views = d.annotate(hba1c, [
    res('b', 't1', '2026-03-01', 54), res('a', 't1', '2026-01-01', 57), res('c', 't1', '2026-03-01', 55),
    res('z', 't1', '2026-05-01', 31, { unit: 'mmol/mol' }),
  ]);
  assert.deepEqual(views.map((v) => v.result.id), ['a', 'b', 'c', 'z']);
  assert.equal(views[0].change, null);
  assert.equal(views[1].change?.delta, -3);
  assert.equal(views[2].change?.delta, 1);
  assert.equal(views[3].change, null);
  assert.equal(views[3].unitChanged, true);
  assert.equal(views[3].band, 'noRange');
  assert.equal(views[1].unitChanged, false);
});

test('defaultTestId opens the test with the newest result', () => {
  const results = [res('a', 't1', '2026-01-01', 57), res('b', 't2', '2026-02-01', 100)];
  assert.equal(d.defaultTestId([hba1c, ldl], results), 't2');
  assert.equal(d.defaultTestId([hba1c, ldl], []), 't1');
  assert.equal(d.defaultTestId([], results), null);
});

test('recentResults are newest first and limited', () => {
  const results = [res('a', 't1', '2026-01-01', 57), res('b', 't2', '2026-02-01', 100), res('c', 't1', '2026-03-01', 54)];
  const recent = d.recentResults([hba1c, ldl], results, 2);
  assert.deepEqual(recent.map((r) => r.view.result.id), ['c', 'b']);
  assert.equal(recent[0].view.change?.delta, -3);
});

test('resultsOfTest keeps only that test, in date order', () => {
  const results = [res('b', 't1', '2026-03-01', 54), res('x', 't2', '2026-01-01', 1), res('a', 't1', '2026-01-01', 57)];
  assert.deepEqual(d.resultsOfTest(results, 't1').map((r) => r.id), ['a', 'b']);
});
