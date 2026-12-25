import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clock, clockAt, length, roughly, targetSpan } from '../src/domain/clock.ts';
import { addDays, daysBetween, isDay, momentOf } from '../src/domain/days.ts';

test('clock times in both styles, around noon and midnight', () => {
  assert.deepEqual(
    [0, 59, 720, 779, 1012, 1439, 1441].map((m) => clock(m, false)),
    ['12:00 am', '12:59 am', '12:00 pm', '12:59 pm', '4:52 pm', '11:59 pm', '12:01 am'],
  );
  assert.deepEqual(
    [0, 545, 1012, 1500].map((m) => clock(m, true)),
    ['00:00', '09:05', '16:52', '01:00'],
  );
});

test('a start is told early and an end late, never the other way round', () => {
  assert.equal(clockAt(900, 119, 'start'), 901);
  assert.equal(clockAt(900, 119, 'end'), 902);
  assert.equal(clockAt(900, 120, 'end'), 902);
});

test('lengths', () => {
  assert.deepEqual([0, 5, 65, 600, 3600].map(length), ['0:00', '0:05', '1:05', '10:00', '60:00']);
  assert.deepEqual([0, 40, 60, 95, 3600, 5040, 7200].map(roughly), [
    '0 min',
    '1 min',
    '1 min',
    '2 min',
    '1 h',
    '1 h 24 min',
    '2 h',
  ]);
});

test('a target before the start is after midnight; equal to it is no target', () => {
  assert.equal(targetSpan(900, 1005), 105);
  assert.equal(targetSpan(1380, 30), 90);
  assert.equal(targetSpan(900, 900), null);
  assert.equal(targetSpan(900, 890), null, 'more than twelve hours is a slip of the finger');
});

test('days', () => {
  assert.equal(addDays('2027-02-28', 1), '2027-03-01');
  assert.equal(daysBetween('2027-03-27', '2027-03-29'), 2, 'across a clock change');
  assert.deepEqual(['2027-02-29', '2027-1-1', 7, ''].map(isDay), [false, false, false, false]);
  const at = new Date(momentOf('2027-05-16', 15 * 60 + 5));
  assert.deepEqual([at.getDate(), at.getHours(), at.getMinutes()], [16, 15, 5]);
});
