import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildReading, classify, defaultRecheckOf, makeReading, RECHECK_MINUTES, recheckDueAt,
} from '../src/domain/readings.ts';
import {
  applySuggestion, describeLimits, hasLimits, LIMIT_SUGGESTIONS, makeUnit,
} from '../src/domain/units.ts';
import { parseTempInput } from '../src/domain/temperature.ts';
import { cleanInitials } from '../src/domain/text.ts';

const NOW = new Date(2026, 11, 5, 8, 5).getTime();
const cooler = makeUnit({ id: 'u1', name: 'Walk-in cooler', kind: 'cold', minTenths: null, maxTenths: 50, intervalHours: 4 });
const hot = makeUnit({ id: 'u2', name: 'Hot holding', kind: 'hot', minTenths: 570, maxTenths: null, intervalHours: 2 });
const blank = makeUnit({ id: 'u3', name: 'Freezer', kind: 'cold', minTenths: null, maxTenths: null, intervalHours: 4 });
const reading = (unit, tenths, extra = {}) => buildReading({ id: 'r1', unit, tenths, initials: 'jd', now: NOW, ...extra });

test('band checks are inclusive at the exact boundaries', () => {
  assert.equal(classify(50, null, 50), 'ok'); // exactly on the maximum
  assert.equal(classify(51, null, 50), 'high');
  assert.equal(classify(49, null, 50), 'ok');
  assert.equal(classify(570, 570, null), 'ok'); // exactly on the minimum
  assert.equal(classify(569, 570, null), 'low');
  assert.equal(classify(571, 570, null), 'ok');
  assert.equal(classify(19, 20, 50), 'low');
  assert.equal(classify(20, 20, 50), 'ok');
  assert.equal(classify(50, 20, 50), 'ok');
  assert.equal(classify(51, 20, 50), 'high');
  assert.equal(classify(-179, null, -180), 'high'); // negative limits
  assert.equal(classify(-180, null, -180), 'ok');
});

test('limits of 41°F and 135°F classify the converted readings consistently', () => {
  const maxF = applySuggestion(LIMIT_SUGGESTIONS[0], 'F').max;
  assert.equal(maxF, 50);
  assert.equal(classify(parseF('41.0'), null, maxF), 'ok');
  assert.equal(classify(parseF('41.1'), null, maxF), 'high');
  assert.equal(classify(parseF('40.9'), null, maxF), 'ok');
  const minF = applySuggestion(LIMIT_SUGGESTIONS[2], 'F').min;
  assert.equal(minF, 572.2);
  assert.equal(classify(parseF('135.0'), minF, null), 'ok');
  assert.equal(classify(parseF('134.9'), minF, null), 'low');
});

const parseF = (text) => parseTempInput(text, 'F');

test('units validate name, kind, limits and interval', () => {
  assert.equal(hasLimits(blank), false);
  assert.equal(hasLimits(cooler), true);
  assert.throws(() => makeUnit({ ...cooler, name: '  ' }), RangeError);
  assert.throws(() => makeUnit({ ...cooler, kind: 'warm' }), RangeError);
  assert.throws(() => makeUnit({ ...cooler, minTenths: 60, maxTenths: 50 }), RangeError);
  assert.doesNotThrow(() => makeUnit({ ...cooler, minTenths: 50, maxTenths: 50 }));
  assert.throws(() => makeUnit({ ...cooler, maxTenths: 3001 }), RangeError);
  assert.throws(() => makeUnit({ ...cooler, maxTenths: 1.55 }), RangeError);
  assert.throws(() => makeUnit({ ...cooler, intervalHours: 0 }), RangeError);
  assert.throws(() => makeUnit({ ...cooler, intervalHours: 25 }), RangeError);
  assert.throws(() => makeUnit({ ...cooler, intervalHours: 1.5 }), RangeError);
  assert.equal(makeUnit({ ...cooler, name: ' Prep rail ' }).name, 'Prep rail');
});

test('limits read back in words and suggestions fill editable starting values', () => {
  const f = (t) => `${t}`;
  assert.equal(describeLimits(cooler, f), 'max 50');
  assert.equal(describeLimits(hot, f), 'min 570');
  assert.equal(describeLimits({ minTenths: 20, maxTenths: 50 }, f), '20 to 50');
  assert.equal(describeLimits(blank, f), 'No limits set');
  assert.deepEqual(applySuggestion(LIMIT_SUGGESTIONS[0], 'C'), { min: null, max: 50 });
  assert.deepEqual(applySuggestion(LIMIT_SUGGESTIONS[1], 'C'), { min: null, max: -180 });
  assert.deepEqual(applySuggestion(LIMIT_SUGGESTIONS[1], 'F'), { min: null, max: -177.8 });
  assert.deepEqual(applySuggestion(LIMIT_SUGGESTIONS[2], 'C'), { min: 570, max: null });
});

test('an in-range reading saves without an action and snapshots the band', () => {
  const r = reading(cooler, 38);
  assert.equal(r.status, 'ok');
  assert.equal(r.action, '');
  assert.equal(r.bandMax, 50);
  assert.equal(r.initials, 'JD');
  assert.equal(r.takenAt, NOW);
});

test('an out-of-range reading cannot be saved without a corrective action', () => {
  assert.throws(() => reading(cooler, 51), /what you did/);
  assert.throws(() => reading(cooler, 51, { action: '   ' }), /what you did/);
  assert.throws(() => reading(hot, 569), /what you did/);
  const ok = reading(cooler, 51, { action: 'Moved food to another unit', note: 'Door left open' });
  assert.equal(ok.status, 'high');
  assert.equal(ok.action, 'Moved food to another unit');
  assert.equal(reading(hot, 569, { action: 'Reheated' }).status, 'low');
});

test('the same rule holds when a reading is rebuilt from storage', () => {
  const base = reading(cooler, 51, { action: 'Discarded food' });
  assert.throws(() => makeReading({ ...base, action: '' }), /what you did/);
  assert.throws(() => makeReading({ ...base, status: 'ok' }), /does not match/);
  assert.throws(() => makeReading({ ...reading(cooler, 40), action: 'Reheated' }), /no corrective action/);
  assert.throws(() => makeReading({ ...base, bandMin: null, bandMax: null }), RangeError);
  assert.throws(() => makeReading({ ...base, recheckOf: base.id }), RangeError);
  assert.throws(() => makeReading({ ...base, takenAt: 5 }), RangeError);
});

test('a unit with no limits cannot record', () => {
  assert.throws(() => reading(blank, 38), /Set limits/);
});

test('the reading must be plausible and no finer than a hundredth', () => {
  assert.throws(() => reading(cooler, 38.55), RangeError);
  assert.throws(() => reading(cooler, 3001, { action: 'Other' }), RangeError);
  assert.throws(() => reading(cooler, -601, { action: 'Other' }), RangeError);
});

test('initials are required, 1 to 4 letters or digits, upper-cased', () => {
  assert.equal(cleanInitials(' jd '), 'JD');
  assert.equal(cleanInitials('a1'), 'A1');
  assert.equal(cleanInitials('राम'), 'राम');
  assert.equal(cleanInitials('éß'), 'ÉSS');
  assert.throws(() => cleanInitials(''), RangeError);
  assert.throws(() => cleanInitials('ABCDE'), RangeError);
  assert.throws(() => cleanInitials('J D'), RangeError);
  assert.throws(() => cleanInitials('J!'), RangeError);
  assert.throws(() => reading(cooler, 38, { initials: '' }), RangeError);
});

test('a recheck links to the last out-of-range reading and is due 30 minutes later', () => {
  const out = reading(cooler, 60, { action: 'Called for service' });
  assert.equal(defaultRecheckOf(out), 'r1');
  assert.equal(defaultRecheckOf(reading(cooler, 40)), null);
  assert.equal(defaultRecheckOf(null), null);
  assert.equal(RECHECK_MINUTES, 30);
  assert.equal(recheckDueAt(out), NOW + 30 * 60_000);
});
