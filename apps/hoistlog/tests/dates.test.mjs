import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addDays, addMonths, assertDateKey, csvCell, daysBetween, endOfMonth, monthKey, monthName, newId, startOfMonth,
} from '../src/domain/index.ts';

test('date keys reject impossible dates', () => {
  assert.throws(() => assertDateKey('2027-02-29'), RangeError);
  assert.throws(() => assertDateKey('2026-1-01'), RangeError);
  assert.throws(() => assertDateKey('1800-01-01'), RangeError);
  assert.throws(() => assertDateKey('not a date'), RangeError);
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
});

test('addMonths clamps to the end of the month', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28');
  assert.equal(addMonths('2024-02-29', 12), '2025-02-28');
  assert.equal(addMonths('2021-03-15', 60), '2026-03-15');
  assert.equal(addMonths('2026-03-31', -1), '2026-02-28');
  assert.equal(addMonths('2026-12-15', 1), '2027-01-15');
});

test('day maths is exact across month and year ends', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2028-03-01', -1), '2028-02-29');
  assert.equal(daysBetween('2026-12-05', '2027-01-01'), 27);
  assert.equal(daysBetween('2026-12-31', '2026-12-01'), -30);
});

test('month helpers', () => {
  assert.equal(monthKey('2026-12-05'), '2026-12');
  assert.equal(startOfMonth('2026-12-05'), '2026-12-01');
  assert.equal(endOfMonth('2026-12-05'), '2026-12-31');
  assert.equal(endOfMonth('2028-02-10'), '2028-02-29');
  assert.equal(monthName('2027-01-01'), 'January');
});

test('ids are prefixed and differ', () => {
  assert.match(newId('bld'), /^bld_[0-9a-z]+$/);
  assert.notEqual(newId('bld', 1, () => 0.1), newId('bld', 1, () => 0.2));
});

test('csv cells neutralise formulas and quote separators', () => {
  for (const lead of ['=', '+', '-', '@', '\t', '\r']) {
    assert.ok(csvCell(`${lead}SUM(1)`).startsWith(`'`) || csvCell(`${lead}SUM(1)`).startsWith(`"'`), `lead ${JSON.stringify(lead)}`);
  }
  assert.equal(csvCell('=1+1'), "'=1+1");
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line\nbreak'), '"line\nbreak"');
});
