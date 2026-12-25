import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readSum, saySum, sumText } from '../src/core/coin.ts';
import { fitLong, frameIn, sayBytes, sideways } from '../src/core/size.ts';
import { isShotPath, shotPath } from '../src/core/paths.ts';
import {
  at,
  dayOf,
  daysBetween,
  dueOf,
  plusDays,
  sayDay,
  sayDue,
  sayStamp,
  sayZone,
} from '../src/core/time.ts';
import { HOUR, id, NOW } from './support/hires.mjs';

const read = (text, places = 2) => {
  const r = readSum(text, places);
  return r.ok ? r.minor : r.why;
};

test('sums are read as whole minor units in the usual spellings', () => {
  for (const [text, minor] of [
    ['150', 15000],
    ['150.5', 15050],
    ['150,50', 15050],
    ['1,250.00', 125000],
    ['1.250,00', 125000],
    ['1 250', 125000],
    ['1,250', 125000],
    ['1,250,000', 125000000],
    ['0.05', 5],
    ['0.29', 29],
    ['1.15', 115],
  ])
    assert.equal(read(text), minor, text);
  assert.equal(read('500.000', 0), 500000);
  assert.equal(read('500000', 0), 500000);
});

test('sums that are odd, negative or could be read two ways are refused', () => {
  for (const text of [
    '-5',
    '1.2.3',
    '1,25,000',
    '12a',
    '$5',
    '.',
    '1.',
    '.5.',
    '0,250',
    '1.234,567',
    '1e5',
    '٣',
  ])
    assert.equal(read(text), 'shape', text);
  assert.equal(read(''), 'empty');
  assert.equal(read('   '), 'empty');
  assert.equal(read('99999999999999'), 'big');
  assert.equal(read('1.5', 0), 'shape');
  assert.equal(
    read('1,250', 3),
    'shape',
    'one and a quarter, or one thousand two hundred and fifty',
  );
  assert.equal(read('1.250', 3), 1250, 'the way the app writes it');
  assert.equal(read('1.250,000', 3), 1250000);
});

test('sums are written with their own mark and digits, and read back the same', () => {
  assert.equal(saySum({ minor: 125000, mark: '$', places: 2 }), '$1,250.00');
  assert.equal(saySum({ minor: 5, mark: '€', places: 2 }), '€0.05');
  assert.equal(saySum({ minor: 500000, mark: 'VND', places: 0 }), 'VND 500,000');
  for (const minor of [1, 99, 100, 123456789])
    for (const places of [0, 2])
      assert.equal(read(sumText({ minor, mark: '', places }), places), minor);
});

test('days are calendar days, also across a change of clocks and a leap day', () => {
  assert.equal(dayOf(NOW), '2026-12-25');
  assert.equal(plusDays('2026-12-31', 1), '2027-01-01');
  assert.equal(plusDays('2028-02-28', 1), '2028-02-29');
  assert.equal(daysBetween('2026-03-01', '2026-11-30'), 274);
  assert.equal(dayOf(at('2026-03-29', 20)), '2026-03-29');
  assert.equal(sayDay('2026-12-25'), '25 Dec 2026');
  assert.equal(sayDay('2026-12-25', '2026-01-01'), '25 Dec');
  assert.equal(sayStamp(NOW), '25 Dec 2026, 8:10 AM');
  assert.equal(sayStamp(new Date(2026, 0, 2, 0, 5).getTime()), '2 Jan 2026, 12:05 AM');
  assert.match(sayZone(NOW), /^UTC[+-]\d\d:\d\d$/);
});

test('the due line says today, tomorrow, days left or how long it is over', () => {
  const due = (ms) => sayDue(dueOf(NOW + ms, NOW));
  assert.equal(sayDue(dueOf(null, NOW)), 'No return time');
  assert.equal(due(8 * HOUR), 'Due today, 4:10 PM');
  assert.equal(due(24 * HOUR), 'Due tomorrow, 8:10 AM');
  assert.equal(due(72 * HOUR), 'Due in 3 days');
  assert.equal(due(-HOUR), 'Over since 7:10 AM');
  assert.equal(due(-24 * HOUR), '1 day over');
  assert.equal(due(-72 * HOUR), '3 days over');
  assert.equal(dueOf(NOW - HOUR, NOW).over, true);
});

test('a picture is bounded on its long edge and never enlarged', () => {
  assert.deepEqual(fitLong(3024, 4032), { width: 1200, height: 1600 });
  assert.deepEqual(fitLong(4032, 3024), { width: 1600, height: 1200 });
  assert.equal(fitLong(1600, 1200), null);
  assert.equal(fitLong(800, 600), null);
  assert.deepEqual(fitLong(20000, 3), { width: 1600, height: 1 });
});

test('the finder frame is 3:4 upright and 4:3 on its side, inside the room it has', () => {
  assert.deepEqual(frameIn(390, 600), { width: 390, height: 520 });
  assert.deepEqual(frameIn(390, 400), { width: 300, height: 400 });
  assert.deepEqual(frameIn(700, 390), { width: 520, height: 390 });
  assert.equal(sideways({ width: 1600, height: 1200 }), true);
  assert.equal(sideways({ width: 1200, height: 1600 }), false);
});

test('storage sizes are said in round figures', () => {
  assert.equal(sayBytes(0), '0 MB');
  assert.equal(sayBytes(40_000), '0.1 MB');
  assert.equal(sayBytes(4_260_000), '4.3 MB');
  assert.equal(sayBytes(153_000_000), '153 MB');
  assert.equal(sayBytes(2_340_000_000), '2.3 GB');
});

test('picture paths stay inside the folder of their hire', () => {
  const path = shotPath(id(1), id(2));
  assert.equal(path, `pictures/${id(1)}/${id(2)}.jpg`);
  assert.equal(isShotPath(path, id(1)), true);
  assert.equal(isShotPath(path, id(3)), false);
  for (const bad of [
    `pictures/${id(1)}/../x.jpg`,
    `/pictures/${id(1)}/${id(2)}.jpg`,
    `pictures/${id(1)}/${id(2)}.jpg/..`,
    `pictures/${id(1)}/${id(2)}.jpg\n`,
    `pictures/${id(1)}/%2e%2e.jpg`,
    `pictures\\${id(1)}\\${id(2)}.jpg`,
    `file:///pictures/${id(1)}/${id(2)}.jpg`,
    '',
    null,
  ])
    assert.equal(isShotPath(bad, id(1)), false, String(bad));
  assert.throws(() => shotPath('..', id(2)));
});
