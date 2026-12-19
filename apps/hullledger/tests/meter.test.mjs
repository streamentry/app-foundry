import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkMeter, cumulate, findViolation, formatHours, meterHint, meterHintFor, meterHintIsWarning, meterHintText, meterPoints, meterState, meterSuggestion, parseHours } from '../src/domain/meter.ts';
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

test('live hint places a typed value against its neighbours', () => {
  const points = meterPoints('v1', [reading('r1', '2026-05-01', 120), reading('r2', '2026-07-01', 150)], [], []);
  assert.deepEqual(meterHint([], { id: 'new', date: '2026-05-01', tenths: 500 }), { kind: 'first' });
  const since = meterHint(points, { id: 'new', date: '2026-08-01', tenths: 1600 });
  assert.equal(since.kind, 'since');
  assert.equal(since.kind === 'since' ? since.deltaTenths : -1, 100);
  assert.equal(since.other.id, 'r2');
  const same = meterHint(points, { id: 'new', date: '2026-08-01', tenths: 1500 });
  assert.equal(same.kind, 'same');
  assert.equal(same.other.id, 'r2');
  const below = meterHint(points, { id: 'new', date: '2026-08-01', tenths: 50 });
  assert.equal(below.kind, 'below-earlier');
  assert.equal(below.other.id, 'r2');
  const above = meterHint(points, { id: 'new', date: '2026-06-01', tenths: 1700 });
  assert.equal(above.kind, 'above-later');
  assert.equal(above.other.id, 'r2');
});

test('live hint ignores the reading being edited', () => {
  const points = meterPoints('v1', [reading('r1', '2026-05-01', 120), reading('r2', '2026-07-01', 150)], [], []);
  const edited = meterHint(points, { id: 'r2', date: '2026-07-01', tenths: 1500 });
  assert.equal(edited.kind, 'since');
  assert.equal(edited.kind === 'since' ? edited.deltaTenths : -1, 300);
  assert.equal(edited.other.id, 'r1');
});

test('live hint text and warning flag for each kind', () => {
  const other = { id: 'r2', date: '2026-07-01', tenths: 1500, reset: false, source: 'reading' };
  assert.equal(meterHintText({ kind: 'first' }), 'First reading for this meter.');
  assert.equal(meterHintText({ kind: 'same', other }), 'Same as 150.0 h on 2026-07-01.');
  assert.equal(meterHintText({ kind: 'since', deltaTenths: 100, other }), '+10.0 h since 150.0 h on 2026-07-01.');
  assert.equal(meterHintText({ kind: 'below-earlier', other }), 'Lower than 150.0 h on 2026-07-01. Saving asks if the meter was reset.');
  assert.equal(meterHintText({ kind: 'above-later', other }), 'Higher than 150.0 h on 2026-07-01, a later reading.');
  assert.equal(meterHintIsWarning({ kind: 'below-earlier', other }), true);
  assert.equal(meterHintIsWarning({ kind: 'above-later', other }), true);
  assert.equal(meterHintIsWarning({ kind: 'since', deltaTenths: 1, other }), false);
  assert.equal(meterHintIsWarning({ kind: 'first' }), false);
});

test('live hint agrees with the save check, including same-day values and resets', () => {
  const points = meterPoints('v1', [reading('r1', '2026-05-01', 120), reading('r2', '2026-07-01', 150), reading('r3', '2026-09-01', 180)], [], []);
  for (const date of ['2026-04-01', '2026-05-01', '2026-06-15', '2026-07-01', '2026-08-01', '2026-09-01', '2026-10-01']) {
    for (const hours of [100, 120, 135, 150, 165, 180, 200]) {
      const tenths = hours * 10;
      const hint = meterHint(points, { id: 'new', date, tenths });
      const check = checkMeter(points, { id: 'new', date, tenths, reset: false }, 'reading');
      const expected = check.ok ? null : check.kind;
      const got = hint.kind === 'below-earlier' || hint.kind === 'above-later' ? hint.kind : null;
      assert.equal(got, expected, `${date} ${hours}`);
    }
  }
  // A confirmed reset is never "lower than before".
  assert.notEqual(meterHint(points, { id: 'new', date: '2026-10-01', tenths: 5, reset: true }).kind, 'below-earlier');
});

test('form hint stays quiet until the date and hours are valid', () => {
  const points = meterPoints('v1', [reading('r1', '2026-05-01', 120)], [], []);
  assert.equal(meterHintFor(points, 'new', null, '130'), null);
  assert.equal(meterHintFor(points, 'new', '2026-06-01', ''), null);
  assert.equal(meterHintFor(points, 'new', '2026-06-01', '12.34'), null);
  assert.equal(meterHintFor(points, 'new', '2026-06-01', '130')?.kind, 'since');
});

test('meter suggestion offers the latest value on or before the service date', () => {
  const points = meterPoints('v1', [reading('r1', '2026-05-01', 120), reading('r2', '2026-07-01', 150), reading('r3', '2026-05-01', 125)], [], [oil]);
  assert.equal(meterSuggestion([], '2026-06-01', 'new'), null);
  assert.equal(meterSuggestion(points, null, 'new'), null);
  assert.equal(meterSuggestion(meterPoints('v1', [reading('r2', '2026-07-01', 150)], [], [oil]), '2026-06-30', 'new'), null);
  const sameDay = meterSuggestion(points, '2026-05-01', 'new');
  assert.equal(sameDay?.id, 'r3');
  assert.equal(sameDay?.tenths, 1250);
  assert.equal(meterSuggestion(points, '2026-08-01', 'new')?.id, 'r2');
  assert.equal(meterSuggestion(points, '2026-08-01', 'r2')?.id, 'r3');
  const before = meterSuggestion(points, '2026-08-01', 'r2');
  assert.equal(before?.date, '2026-05-01');
  // A reset point is still the meter value at that time.
  const withReset = meterPoints('v1', [reading('r1', '2026-05-01', 120), reading('r2', '2026-06-01', 0, { meterReset: true })], [], [oil]);
  assert.equal(meterSuggestion(withReset, '2026-07-01', 'new')?.id, 'r2');
  // The input array is not reordered.
  const unsorted = [points[2], points[0], points[1]].filter(Boolean);
  const snapshot = unsorted.map((p) => p.id).join(',');
  meterSuggestion(unsorted, '2026-08-01', 'new');
  assert.equal(unsorted.map((p) => p.id).join(','), snapshot);
});
