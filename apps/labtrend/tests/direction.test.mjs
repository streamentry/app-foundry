import test from 'node:test';
import assert from 'node:assert/strict';
import { directionWords, latestDirection } from '../src/domain/direction.ts';
import { hba1c, ldl, res } from './fixtures.mjs';

test('no results or one result: no direction', () => {
  assert.equal(latestDirection([], 't1'), null);
  assert.equal(latestDirection([res('a', 't1', '2026-01-01', 57)], 't1'), null);
});

test('up, down and same compare the newest result with the one before it', () => {
  assert.equal(latestDirection([res('a', 't1', '2026-01-01', 54), res('b', 't1', '2026-02-01', 57)], 't1'), 'up');
  assert.equal(latestDirection([res('a', 't1', '2026-01-01', 57), res('b', 't1', '2026-02-01', 54)], 't1'), 'down');
  assert.equal(latestDirection([res('a', 't1', '2026-01-01', 54), res('b', 't1', '2026-02-01', 54)], 't1'), 'same');
});

test('a unit change between the two latest results gives unit', () => {
  const results = [res('a', 't1', '2026-01-01', 57), res('b', 't1', '2026-02-01', 31, { unit: 'mmol/mol' })];
  assert.equal(latestDirection(results, 't1'), 'unit');
});

test('out-of-order input still uses the latest two by date', () => {
  const results = [
    res('c', 't1', '2026-03-01', 50),
    res('a', 't1', '2026-01-01', 60),
    res('b', 't1', '2026-02-01', 57),
  ];
  assert.equal(latestDirection(results, 't1'), 'down');
});

test('results of other tests are ignored', () => {
  const results = [
    res('a', 't1', '2026-01-01', 57),
    res('x', 't2', '2026-02-01', 100),
    res('y', 't2', '2026-03-01', 120),
  ];
  assert.equal(latestDirection(results, 't1'), null);
  assert.equal(latestDirection(results, 't2'), 'up');
  assert.equal(latestDirection(results, hba1c.id), null);
  assert.equal(latestDirection(results, ldl.id), 'up');
});

test('directionWords maps every direction to plain words', () => {
  assert.equal(directionWords('up'), 'latest up');
  assert.equal(directionWords('down'), 'latest down');
  assert.equal(directionWords('same'), 'no change');
  assert.equal(directionWords('unit'), 'unit changed');
});
