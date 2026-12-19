import test from 'node:test';
import assert from 'node:assert/strict';
import { lastResultOf, slipCheck } from '../src/domain/entry.ts';
import { res } from './fixtures.mjs';

test('lastResultOf: none when the test has no results', () => {
  assert.equal(lastResultOf([res('a', 't2', '2026-01-01', 100)], 't1'), undefined);
  assert.equal(lastResultOf([], 't1'), undefined);
});

test('lastResultOf: the latest by date, not by input order', () => {
  const results = [res('b', 't1', '2026-03-01', 54), res('a', 't1', '2026-01-01', 57), res('c', 't1', '2026-02-01', 55)];
  assert.equal(lastResultOf(results, 't1')?.id, 'b');
});

test('lastResultOf: ties on date go to the later id', () => {
  const results = [res('a', 't1', '2026-03-01', 54), res('b', 't1', '2026-03-01', 55)];
  assert.equal(lastResultOf(results, 't1')?.id, 'b');
});

test('lastResultOf: excludeId leaves out the result being edited', () => {
  const results = [res('a', 't1', '2026-01-01', 57), res('b', 't1', '2026-03-01', 54)];
  assert.equal(lastResultOf(results, 't1', 'b')?.id, 'a');
  assert.equal(lastResultOf([res('b', 't1', '2026-03-01', 54)], 't1', 'b'), undefined);
});

test('lastResultOf: beforeDate keeps only results on or before that date', () => {
  const results = [res('a', 't1', '2026-01-01', 57), res('b', 't1', '2026-03-01', 54), res('c', 't1', '2026-05-01', 53)];
  assert.equal(lastResultOf(results, 't1', 'c', '2026-03-01')?.id, 'b');
  assert.equal(lastResultOf(results, 't1', 'a', '2025-12-31'), undefined);
});

test('slipCheck: no previous value, or a different unit, is never flagged', () => {
  assert.equal(slipCheck(undefined, 500, '%'), null);
  assert.equal(slipCheck({ mantissa: 57, unit: 'mg/dL' }, 570, '%'), null);
  assert.equal(slipCheck({ mantissa: 57, unit: '%' }, 570, ' % '), 'tenfoldUp');
  assert.equal(slipCheck({ mantissa: 57, unit: '%' }, 570, 'mg/dL'), null);
});

test('slipCheck: zero on either side is never flagged', () => {
  assert.equal(slipCheck({ mantissa: 0, unit: '%' }, 500, '%'), null);
  assert.equal(slipCheck({ mantissa: 57, unit: '%' }, 0, '%'), null);
});

test('slipCheck: exactly ten times up is flagged, 9.99 times is not', () => {
  assert.equal(slipCheck({ mantissa: 50, unit: '%' }, 500, '%'), 'tenfoldUp');
  assert.equal(slipCheck({ mantissa: 100, unit: '%' }, 999, '%'), null);
});

test('slipCheck: exactly a tenth is flagged, just above a tenth is not', () => {
  assert.equal(slipCheck({ mantissa: 500, unit: '%' }, 50, '%'), 'tenfoldDown');
  assert.equal(slipCheck({ mantissa: 500, unit: '%' }, 51, '%'), null);
});

test('slipCheck: negative values compare by absolute size', () => {
  assert.equal(slipCheck({ mantissa: -20, unit: '%' }, -200, '%'), 'tenfoldUp');
  assert.equal(slipCheck({ mantissa: -200, unit: '%' }, -20, '%'), 'tenfoldDown');
  assert.equal(slipCheck({ mantissa: -20, unit: '%' }, 200, '%'), 'tenfoldUp');
  assert.equal(slipCheck({ mantissa: -20, unit: '%' }, -25, '%'), null);
});
