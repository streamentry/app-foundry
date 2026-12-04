import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkMeter, cumulate, findViolation, formatHours, meterPoints, meterState, parseHours } from '../src/domain/meter.ts';
import { makeReading } from '../src/domain/vessel.ts';
import { entry, oil, reading } from './fixtures.mjs';

test('hours parse strictly into integer tenths', () => {
  assert.equal(parseHours(''), null);
  assert.equal(parseHours('1234'), 12340);
  assert.equal(parseHours('1,234.5'), 12345);
  assert.equal(parseHours('0.1'), 1);
  for (const bad of ['-1', '12.34', '1e3', '1,23', 'abc', '12h', '100000']) assert.throws(() => parseHours(bad), RangeError, bad);
  assert.equal(formatHours(12345), '1,234.5');
  assert.equal(formatHours(-25), '-2.5');
  assert.throws(() => makeReading({ id: 'r', vesselId: 'v1', date: '2026-01-01', tenths: 1.5, meterReset: false }), RangeError);
});

test('timeline merges readings and service hours for the vessel only', () => {
  const points = meterPoints('v1',
    [reading('r1', '2026-05-01', 120), { ...reading('r9', '2026-05-01', 999), vesselId: 'v2' }],
    [entry('e1', 'i1', '2026-04-01', 100), entry('e2', 'i1', '2026-06-01', null)],
    [oil]);
  assert.deepEqual(points.map((p) => p.id), ['e1', 'r1']);
  assert.equal(meterState(points).display, 1200);
});

test('a lower reading needs a confirmed reset; a higher past reading conflicts', () => {
  const points = meterPoints('v1', [reading('r1', '2026-05-01', 120), reading('r2', '2026-07-01', 150)], [], [oil]);
  assert.deepEqual(checkMeter(points, { id: 'new', date: '2026-08-01', tenths: 1600, reset: false }, 'reading'), { ok: true });
  const back = checkMeter(points, { id: 'new', date: '2026-08-01', tenths: 50, reset: false }, 'reading');
  assert.equal(back.ok, false);
  assert.equal(back.kind, 'below-earlier');
  assert.equal(back.other.id, 'r2');
  assert.deepEqual(checkMeter(points, { id: 'new', date: '2026-08-01', tenths: 50, reset: true }, 'reading'), { ok: true });
  const past = checkMeter(points, { id: 'new', date: '2026-06-01', tenths: 1700, reset: false }, 'reading');
  assert.equal(past.kind, 'above-later');
  assert.equal(past.other.id, 'r2');
  // Equal readings are fine; editing a point is checked without its old value.
  assert.deepEqual(checkMeter(points, { id: 'r2', date: '2026-07-01', tenths: 1200, reset: false }, 'reading'), { ok: true });
});

test('cumulative hours continue across a confirmed meter reset', () => {
  const points = meterPoints('v1', [
    reading('r1', '2026-01-01', 900),
    reading('r2', '2026-02-01', 950),
    reading('r3', '2026-02-01', 0, { meterReset: true }),
    reading('r4', '2026-03-01', 20),
  ], [], [oil]);
  assert.equal(findViolation(points), null);
  assert.deepEqual(cumulate(points).map((p) => p.cumulative), [9000, 9500, 9500, 9700]);
  const state = meterState(points);
  assert.equal(state.display, 200);
  assert.equal(state.cumulative, 9700);
  assert.equal(findViolation(meterPoints('v1', [reading('a', '2026-01-01', 10), reading('b', '2026-02-01', 5)], [], [])).point.id, 'b');
});
