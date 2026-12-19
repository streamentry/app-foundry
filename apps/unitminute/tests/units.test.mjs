import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';

const timed = (code, minutes) => ({ code, timed: true, minutes });

test('units for minutes follow floor((T + 7) / 15)', () => {
  const table = [[0, 0], [1, 0], [7, 0], [8, 1], [22, 1], [23, 2], [37, 2], [38, 3], [52, 3], [53, 4], [67, 4], [68, 5], [120, 8]];
  for (const [minutes, units] of table) assert.equal(d.unitsForMinutes(minutes), units, `${minutes} min`);
});

test('unitsForMinutes rejects negatives and fractions', () => {
  assert.throws(() => d.unitsForMinutes(-1), RangeError);
  assert.throws(() => d.unitsForMinutes(1.5), RangeError);
});

test('two codes: 23 + 12 minutes gives 2 units, the larger remainder takes the leftover', () => {
  const r = d.computeUnits([timed('97110', 23), timed('97530', 12)]);
  assert.equal(r.timedMinutes, 35);
  assert.equal(r.timedUnits, 2);
  assert.equal(r.leftover, 1);
  assert.equal(r.tie, null);
  assert.equal(r.resolved, true);
  assert.deepEqual(r.lines.map((l) => [l.code, l.wholeUnits, l.remainder, l.extraUnit, l.units]), [['97110', 1, 8, 0, 1], ['97530', 0, 12, 1, 1]]);
  assert.equal(r.totalUnits, 2);
});

test('the working shows each step as a line of arithmetic', () => {
  const r = d.computeUnits([timed('97110', 23), timed('97530', 12)]);
  assert.equal(r.steps[0], 'Timed minutes: 23 + 12 = 35 min');
  assert.equal(r.steps[1], 'Units: floor((35 + 7) / 15) = 2');
  assert.ok(r.steps.some((s) => s.startsWith('Whole 15s: 97110 floor(23/15) = 1; 97530 floor(12/15) = 0')));
  assert.ok(r.steps.includes('Left over: 2 − 1 = 1'));
  assert.ok(r.steps.includes('97530 remainder 12 mod 15 = 12 → +1'));
});

test('under 8 timed minutes is zero units', () => {
  const r = d.computeUnits([timed('97110', 7)]);
  assert.equal(r.totalUnits, 0);
  assert.equal(r.lines[0].units, 0);
});

test('one code: 38 minutes is 3 units (2 whole plus the leftover)', () => {
  const r = d.computeUnits([timed('97110', 38)]);
  assert.equal(r.timedUnits, 3);
  assert.equal(r.lines[0].wholeUnits, 2);
  assert.equal(r.lines[0].extraUnit, 1);
  assert.equal(r.lines[0].units, 3);
});

test('exact multiples of 15 need no leftover', () => {
  const r = d.computeUnits([timed('A', 15), timed('B', 30)]);
  assert.equal(r.timedUnits, 3);
  assert.equal(r.leftover, 0);
  assert.deepEqual(r.lines.map((l) => l.units), [1, 2]);
});

test('three equal remainders tie: two slots among three codes need the user to choose', () => {
  const inputs = [timed('A', 10), timed('B', 10), timed('C', 10)];
  const open = d.computeUnits(inputs);
  assert.equal(open.timedUnits, 2);
  assert.deepEqual(open.tie, { codes: ['A', 'B', 'C'], slots: 2 });
  assert.equal(open.resolved, false);
  assert.ok(open.steps.some((s) => s.startsWith('Tie — you choose 2 of A, B, C')));
  const chosen = d.computeUnits(inputs, ['A', 'C']);
  assert.equal(chosen.resolved, true);
  assert.deepEqual(chosen.lines.map((l) => l.units), [1, 0, 1]);
  assert.equal(chosen.lines.reduce((n, l) => n + l.units, 0), chosen.timedUnits);
});

test('a wrong number of picks, a duplicate or a code outside the tie leaves the tie unresolved', () => {
  const inputs = [timed('A', 10), timed('B', 10), timed('C', 10)];
  assert.equal(d.computeUnits(inputs, ['A']).resolved, false);
  assert.equal(d.computeUnits(inputs, ['A', 'A']).resolved, false);
  assert.equal(d.computeUnits(inputs, ['A', 'Z']).resolved, false);
  assert.equal(d.computeUnits(inputs, ['A', 'B', 'C']).resolved, false);
});

test('two codes with 8 minutes each tie for one unit', () => {
  const r = d.computeUnits([timed('A', 8), timed('B', 8)], ['B']);
  assert.equal(r.timedUnits, 1);
  assert.deepEqual(r.lines.map((l) => [l.code, l.units]), [['A', 0], ['B', 1]]);
});

test('a tie below the cut still lets the larger remainder win first', () => {
  const inputs = [timed('A', 14), timed('B', 7), timed('C', 7)];
  const r = d.computeUnits(inputs, ['C']);
  assert.equal(r.timedUnits, 2);
  assert.deepEqual(r.tie, { codes: ['B', 'C'], slots: 1 });
  assert.deepEqual(r.lines.map((l) => [l.code, l.units]), [['A', 1], ['B', 0], ['C', 1]]);
  assert.equal(d.computeUnits(inputs).resolved, false);
});

test('untimed services count one unit each and are listed separately', () => {
  const r = d.computeUnits([timed('97110', 8), { code: '97010', timed: false, minutes: 0 }, { code: '97014', timed: false, minutes: 0 }]);
  assert.equal(r.timedUnits, 1);
  assert.equal(r.untimedUnits, 2);
  assert.equal(r.totalUnits, 3);
  assert.deepEqual(r.untimed, ['97010', '97014']);
  assert.ok(r.steps.includes('Untimed: 97010, 97014 = 2'));
});

test('an untimed code used twice counts once', () => {
  const r = d.computeUnits([{ code: 'X', timed: false, minutes: 0 }, { code: 'X', timed: false, minutes: 0 }]);
  assert.equal(r.untimedUnits, 1);
});

test('segments of the same timed code are added together before the rule is applied', () => {
  const r = d.computeUnits([timed('97110', 10), timed('97530', 5), timed('97110', 13)]);
  assert.equal(r.lines.length, 2);
  assert.equal(r.lines[0].minutes, 23);
  assert.equal(r.timedMinutes, 28);
  assert.equal(r.timedUnits, 2);
});

test('codes with zero minutes are left out of the lines', () => {
  const r = d.computeUnits([timed('A', 0), timed('B', 9)]);
  assert.deepEqual(r.lines.map((l) => l.code), ['B']);
});

test('negative or fractional minutes are rejected', () => {
  assert.throws(() => d.computeUnits([timed('A', -1)]), RangeError);
  assert.throws(() => d.computeUnits([timed('A', 1.5)]), RangeError);
});

test('the leftover units always add up to the total, for many random sessions', () => {
  let seed = 7;
  const next = () => { seed = (seed * 48271) % 2147483647; return seed; };
  for (let n = 0; n < 500; n += 1) {
    const count = 1 + (next() % 5);
    const inputs = Array.from({ length: count }, (_, i) => timed(`C${i}`, next() % 70));
    const open = d.computeUnits(inputs);
    const picks = open.tie ? open.tie.codes.slice(0, open.tie.slots) : [];
    const r = d.computeUnits(inputs, picks);
    assert.equal(r.resolved, true);
    assert.equal(r.lines.reduce((sum, l) => sum + l.units, 0), r.timedUnits, JSON.stringify(inputs));
    assert.ok(r.lines.every((l) => l.units >= l.wholeUnits && l.units <= l.wholeUnits + 1));
  }
});

test('the rule source is named', () => {
  assert.match(d.RULE_SOURCE, /Pub\. 100-04, Ch\. 5/);
  assert.match(d.RULE_SOURCE, /Your payer may differ/);
});

test('dial: nothing timed is an empty first lap', () => {
  const s = d.dialState([]);
  assert.equal(s.lap, 1);
  assert.equal(s.lapSeconds, 0);
  assert.ok(s.bars.every((b) => b === -1));
  assert.equal(s.bars.length, 60);
});

test('dial: each bar is 15 seconds and the threshold bar is the 8-minute mark', () => {
  assert.equal(d.BAR_SECONDS, 15);
  assert.equal(d.THRESHOLD_BAR, 32);
  const s = d.dialState([100]);
  assert.equal(s.bars.filter((b) => b === 0).length, 6);
  assert.equal(s.pastThreshold, false);
});

test('dial: the threshold is crossed at 480 seconds', () => {
  assert.equal(d.dialState([479]).pastThreshold, false);
  assert.equal(d.dialState([480]).pastThreshold, true);
});

test('dial: a full lap fills all 60 bars, then a new lap starts empty', () => {
  const full = d.dialState([900]);
  assert.equal(full.lap, 1);
  assert.equal(full.bars.filter((b) => b >= 0).length, 60);
  const next = d.dialState([901]);
  assert.equal(next.lap, 2);
  assert.equal(next.lapSeconds, 1);
  assert.equal(next.bars.filter((b) => b >= 0).length, 0);
});

test('dial: segments colour their own stretch of the lap', () => {
  const s = d.dialState([300, 300]);
  assert.equal(s.bars[0], 0);
  assert.equal(s.bars[19], 0);
  assert.equal(s.bars[20], 1);
  assert.equal(s.bars[39], 1);
  assert.equal(s.bars[40], -1);
});

test('dial: the second lap shows only the segments inside it', () => {
  const s = d.dialState([600, 600]);
  assert.equal(s.lap, 2);
  assert.equal(s.lapSeconds, 300);
  assert.ok(s.bars.slice(0, 20).every((b) => b === 1));
});

test('minutes to the next unit: 0→8, 7→1, 8→15, 22→1, 23→15, 37→1, 38→15', () => {
  const table = [[0, 8], [7, 1], [8, 15], [22, 1], [23, 15], [37, 1], [38, 15]];
  for (const [minutes, next] of table) assert.equal(d.minutesToNextUnit(minutes), next, `${minutes} min`);
});

test('minutes to the next unit always reaches exactly one more unit, and one minute earlier is still the old count', () => {
  for (let total = 0; total <= 200; total += 1) {
    const n = d.minutesToNextUnit(total);
    assert.equal(d.unitsForMinutes(total + n), d.unitsForMinutes(total) + 1, `${total} min + ${n}`);
    assert.equal(d.unitsForMinutes(total + n - 1), d.unitsForMinutes(total), `${total} min + ${n} - 1`);
  }
});

test('minutesToNextUnit rejects negatives and fractions like unitsForMinutes', () => {
  assert.throws(() => d.minutesToNextUnit(-1), RangeError);
  assert.throws(() => d.minutesToNextUnit(1.5), RangeError);
});
