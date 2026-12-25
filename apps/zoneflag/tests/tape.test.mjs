import test from 'node:test';
import assert from 'node:assert/strict';
import { crossing } from '../src/yard/crossing.ts';
import {
  INCH,
  LONGEST,
  MM,
  readFeet,
  readMeters,
  sayLength,
  SIXTEENTH,
  tapeFields,
} from '../src/yard/tape.ts';

const why = (read) => (read.ok ? 'read' : read.why);

test('one whole number holds a sixteenth of an inch and a millimeter exactly', () => {
  assert.equal(MM * 254, INCH * 10);
  assert.equal(SIXTEENTH * 16, INCH);
  assert.ok(Number.isInteger(MM) && Number.isInteger(SIXTEENTH));
});

test('feet and inches are read exactly', () => {
  const cases = [
    ['14', '3', (14 * 12 + 3) * 16],
    ['6', '', 6 * 12 * 16],
    ['', '27', 27 * 16],
    ['0', '4', 4 * 16],
    ['14', '3 1/2', (14 * 12 + 3) * 16 + 8],
    ['', '3/4', 12],
    ['2', '0.0625', 24 * 16 + 1],
    ['2', '11,5', (24 + 11) * 16 + 8],
    [' 9 ', ' 0 ', 9 * 12 * 16],
    ['٣', '', 3 * 12 * 16],
  ];
  for (const [f, i, sixteenths] of cases) {
    const got = readFeet(f, i);
    assert.deepEqual(got, { ok: true, length: sixteenths * SIXTEENTH }, `${f} ft ${i} in`);
  }
});

test('what is not a length on a tape is refused with a reason', () => {
  const cases = [
    ['', '', 'empty'],
    ['0', '0', 'zero'],
    ['-3', '', 'not_a_number'],
    ['+3', '', 'not_a_number'],
    ['3.5', '2', 'not_a_number'],
    ['1e2', '', 'not_a_number'],
    ['0x10', '', 'not_a_number'],
    ['3', '1/0', 'not_a_number'],
    ['3', '5/4', 'not_a_number'],
    ['3', '1/3', 'not_sixteenths'],
    ['3', '3.3', 'not_sixteenths'],
    ['3', '12', 'inches_over'],
    ['3', '11 16/16', 'not_a_number'],
    ['Infinity', '', 'not_a_number'],
    ['3 4', '', 'not_a_number'],
    ['99999', '', 'too_long'],
    ['9'.repeat(400), '', 'too_long'],
    ['3', '1/2 1', 'not_a_number'],
    ['3', '.5.5', 'not_a_number'],
  ];
  for (const [f, i, reason] of cases) assert.equal(why(readFeet(f, i)), reason, `"${f}" "${i}"`);
});

test('meters are read to the millimeter and no further', () => {
  assert.deepEqual(readMeters('4.35'), { ok: true, length: 4350 * MM });
  assert.deepEqual(readMeters('4,35'), { ok: true, length: 4350 * MM });
  assert.deepEqual(readMeters('0.001'), { ok: true, length: MM });
  assert.deepEqual(readMeters('.5'), { ok: true, length: 500 * MM });
  assert.deepEqual(readMeters('12'), { ok: true, length: 12_000 * MM });
  for (const bad of ['1.2345', '1,234.5', '1 234', '4.', '-1', '1e1', 'NaN', '4m'])
    assert.equal(why(readMeters(bad)), 'not_a_number', bad);
  assert.equal(why(readMeters('')), 'empty');
  assert.equal(why(readMeters('0,000')), 'zero');
  assert.equal(why(readMeters('301')), 'too_long');
  assert.deepEqual(readMeters('300'), { ok: true, length: LONGEST });
});

test('every sixteenth up to 40 feet and every millimeter up to 5 m survives writing and reading', () => {
  for (let n = 1; n <= 40 * 12 * 16; n += 1) {
    const f = tapeFields(n * SIXTEENTH, 'feet');
    assert.deepEqual(readFeet(f.feet, f.inches), { ok: true, length: n * SIXTEENTH });
  }
  for (let n = 1; n <= 5000; n += 1) {
    const f = tapeFields(n * MM, 'meters');
    assert.deepEqual(readMeters(f.meters), { ok: true, length: n * MM });
  }
});

test('a length is said the way people say it, and "about" when it was measured in the other system', () => {
  const ft = (f, i) => readFeet(f, i).length;
  assert.equal(sayLength(ft('14', '3'), 'feet'), '14 ft 3 in');
  assert.equal(sayLength(ft('6', ''), 'feet'), '6 ft');
  assert.equal(sayLength(ft('', '4 1/2'), 'feet'), '4 1/2 in');
  assert.equal(sayLength(ft('', '1/16'), 'feet'), '1/16 in');
  assert.equal(sayLength(readMeters('4.35').length, 'meters'), '4.35 m');
  assert.equal(sayLength(readMeters('0.1').length, 'meters'), '10 cm');
  assert.equal(sayLength(readMeters('0.105').length, 'meters'), '10.5 cm');
  assert.equal(sayLength(ft('14', '3'), 'meters'), 'about 4.34 m');
  assert.equal(sayLength(readMeters('4.35').length, 'feet'), 'about 14 ft 3 1/4 in');
  assert.equal(sayLength(readMeters('0.304').length, 'feet'), 'about 1 ft');
});

const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

test('with the distance between the points the drawing is to scale', () => {
  const d = crossing(3 * MM, 4 * MM, 5 * MM);
  assert.equal(d.meets, true);
  assert.equal(d.scaled, true);
  assert.ok(Math.abs(dist(d.a, d.spot) - d.ra) < 1e-9);
  assert.ok(Math.abs(dist(d.b, d.spot) - d.rb) < 1e-9);
  assert.ok(Math.abs(dist(d.a, d.b) / d.ra - 5 / 3) < 1e-9);
});

test('three lengths that cannot meet are found out, and a straight line still meets', () => {
  assert.deepEqual(crossing(2 * MM, 2 * MM, 5 * MM), { meets: false, gap: 'short' });
  assert.deepEqual(crossing(20 * MM, 2 * MM, 5 * MM), { meets: false, gap: 'inside' });
  assert.equal(crossing(2 * MM, 3 * MM, 5 * MM).meets, true);
});

test('without that distance any two tapes make a sketch that fits the card', () => {
  for (const [a, b] of [
    [1, 1],
    [1, 5000],
    [4343, 1829],
    [300_000, 1],
  ]) {
    const d = crossing(a * MM, b * MM, null);
    assert.equal(d.scaled, false);
    for (const p of [d.a, d.b, d.spot]) {
      assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1, JSON.stringify(d));
    }
  }
});
