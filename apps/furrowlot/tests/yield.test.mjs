import assert from 'node:assert/strict';
import { test } from 'node:test';
import { saveBed } from '../src/domain/farm.ts';
import { bedYields, fieldStrips } from '../src/domain/yield.ts';
import { seasonTotals, seasonsOf } from '../src/domain/season.ts';
import { lastBedFor, overdueBeds, recentFirst, usualGap } from '../src/domain/habits.ts';
import { bed, farmOf, pick, send } from './kit.mjs';

const D = '2026-07-20';

function season() {
  let f = farmOf();
  f = pick(f, '2026-07-06', 'carrot', 'b1', 31_800); // 30 kg
  f = pick(f, '2026-07-13', 'carrot', 'b1', 31_800); // 30 kg
  f = pick(f, '2026-07-13', 'kale', 'b2', 16_800); // 15 kg
  f = pick(f, D, 'kale', 'b2', 16_800); // 15 kg
  f = pick(f, '2025-07-20', 'kale', 'b2', 9800); // last year: 8 kg
  return f;
}

test('each bed yields its weight per metre in the season asked for', () => {
  const y = bedYields(season(), 2026);
  assert.deepEqual(
    y.map((b) => [b.bedId, b.grams, b.gramsPerMetre]),
    [
      ['b1', 60_000, 2000],
      ['b2', 30_000, 2000],
    ],
  );
  assert.deepEqual(y[1].byCrop, [{ cropId: 'kale', grams: 30_000 }]);
  assert.equal(bedYields(season(), 2025)[1].grams, 8000);
  assert.equal(bedYields(season(), 2025)[0].grams, 0);
});

test('strips are drawn to scale: length against the longest bed, fill against the best yield', () => {
  let f = season();
  f = saveBed(f, bed('b3', 6000));
  f = pick(f, D, 'carrot', 'b3', 31_800); // 30 kg on 60 m: 500 g/m
  const strips = fieldStrips(f, 2026);
  assert.deepEqual(
    strips.map((s) => [s.bedId, s.length, s.fill]),
    [
      ['b1', 0.5, 1],
      ['b2', 0.25, 1],
      ['b3', 1, 0.25],
    ],
  );
  const empty = fieldStrips(farmOf(), 2026);
  assert.deepEqual(
    empty.map((s) => s.fill),
    [0, 0],
  );
  const retired = fieldStrips(
    { ...f, beds: f.beds.map((b) => (b.id === 'b3' ? { ...b, retired: true } : b)) },
    2026,
  );
  assert.equal(retired.length, 3, 'a retired bed with picks this season is still drawn');
  const idle = fieldStrips(
    { ...farmOf(), beds: farmOf().beds.map((b) => ({ ...b, retired: true })) },
    2026,
  );
  assert.equal(idle.length, 0);
});

test('season totals by crop and by where it went', () => {
  let f = season();
  f = send(f, '2026-07-06', 'carrot', 'market', 20_000);
  f = send(f, '2026-07-06', 'carrot', 'culled', 6000);
  f = send(f, '2026-07-13', 'kale', 'box', 15_000);
  const t = seasonTotals(f, 2026);
  assert.equal(t.harvestedG, 90_000);
  assert.deepEqual(t.byCrop, [
    { cropId: 'carrot', grams: 60_000 },
    { cropId: 'kale', grams: 30_000 },
  ]);
  assert.deepEqual(t.byKind, {
    market: 20_000,
    box: 15_000,
    restaurant: 0,
    donated: 0,
    culled: 6000,
  });
  assert.equal(t.sentG, 41_000);
  assert.equal(t.unsentG, 49_000);
  assert.equal(t.culledShare, 6000 / 90_000);
  assert.equal(t.days, 3);
  assert.deepEqual(seasonsOf(f, 2026), [2026, 2025]);
  assert.deepEqual(seasonsOf(farmOf(), 2026), [2026]);
  assert.equal(seasonTotals(farmOf(), 2026).culledShare, 0);
});

test('recent crops and beds come first on the weigh screen', () => {
  const f = season();
  assert.deepEqual(
    recentFirst(f.crops, f.picks, (p) => p.cropId).map((c) => c.id),
    ['kale', 'carrot'],
  );
  assert.deepEqual(
    recentFirst(f.beds, f.picks, (p) => p.bedId).map((b) => b.id),
    ['b2', 'b1'],
  );
  assert.equal(lastBedFor(f, 'carrot'), 'b1');
  assert.equal(lastBedFor(f, 'beet'), null);
  const hidden = recentFirst(
    f.crops.map((c) => ({ ...c, retired: c.id === 'kale' })),
    f.picks,
    (p) => p.cropId,
  );
  assert.deepEqual(
    hidden.map((c) => c.id),
    ['carrot'],
  );
});

test('a bed has its own usual gap between picking days', () => {
  assert.equal(usualGap(['2026-07-01', '2026-07-04', '2026-07-08', '2026-07-11']), 3);
  assert.equal(usualGap(['2026-07-01', '2026-07-08']), null, 'two days are not a habit');
  assert.equal(usualGap(['2026-07-01', '2026-07-01', '2026-07-08']), null);
});

test('a bed is overdue once it is well past its own gap, and stops being so when picked', () => {
  let f = farmOf();
  for (const day of ['2026-07-01', '2026-07-04', '2026-07-08', '2026-07-11'])
    f = pick(f, day, 'kale', 'b2', 5800);
  assert.deepEqual(overdueBeds(f, '2026-07-14'), []);
  assert.deepEqual(overdueBeds(f, '2026-07-15'), []);
  const late = overdueBeds(f, '2026-07-17');
  assert.deepEqual(
    late.map((b) => [b.bedId, b.days, b.usual, b.lastG]),
    [['b2', 6, 3, 4000]],
  );
  assert.deepEqual(overdueBeds(pick(f, '2026-07-17', 'kale', 'b2', 5800), '2026-07-17'), []);
  assert.deepEqual(overdueBeds(f, '2026-09-30'), [], 'long silence means the crop is over');
  const gone = { ...f, beds: f.beds.map((b) => ({ ...b, retired: true })) };
  assert.deepEqual(overdueBeds(gone, '2026-07-17'), []);
});
