import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  EMPTY_FARM,
  addDispatch,
  removeBed,
  removeContainer,
  removeCrop,
  removeDispatch,
  removeOutlet,
  removePick,
  saveBed,
  saveCrop,
  saveDispatch,
  savePick,
  suggestCode,
} from '../src/domain/farm.ts';
import { lotCode, lotLabel, lotOf, lotsOf, unsentLots } from '../src/domain/lots.ts';
import { bed, crop, farmOf, pick, send } from './kit.mjs';

const D = '2026-12-24';

test('a pick joins the lot of its crop and day', () => {
  let f = farmOf();
  f = pick(f, D, 'carrot', 'b1', 13_000);
  f = pick(f, D, 'carrot', 'b2', 9800, 2);
  f = pick(f, D, 'kale', 'b2', 4000, 0);
  f = pick(f, '2026-12-23', 'carrot', 'b1', 6800);
  const lots = lotsOf(f);
  assert.equal(lots.length, 3);
  const today = lotOf(f, 'carrot', D);
  assert.equal(today.netG, 11_200 + 6200);
  assert.deepEqual(today.bedIds, ['b1', 'b2']);
  assert.equal(today.picks.length, 2);
  assert.equal(today.sentG, 0);
  assert.equal(today.leftG, 17_400);
  // Newest day first, then by crop name.
  assert.deepEqual(
    lots.map((l) => `${l.cropId} ${l.day}`),
    [`carrot ${D}`, `kale ${D}`, 'carrot 2026-12-23'],
  );
  assert.equal(lotOf(f, 'kale', '2026-12-23'), null);
});

test('lot codes are short on the crate and unambiguous across years', () => {
  assert.equal(lotCode('CAR', D), 'CAR-1224');
  assert.equal(lotCode('KAL', '2026-03-05'), 'KAL-0305');
  assert.equal(lotLabel('CAR', D, '2026-12-30'), 'CAR-1224');
  assert.equal(lotLabel('CAR', '2025-12-24', '2026-12-24'), 'CAR-1224 (2025)');
  let f = farmOf();
  f = pick(f, '2025-12-24', 'carrot', 'b1', 5000);
  f = pick(f, D, 'carrot', 'b1', 6000);
  const keys = lotsOf(f).map((l) => l.key);
  assert.equal(new Set(keys).size, 2);
});

test('a lot cannot send more than it has left', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  f = send(f, D, 'carrot', 'market', 8000);
  assert.equal(lotOf(f, 'carrot', D).leftG, 3200);
  assert.throws(() => send(f, D, 'carrot', 'restaurant', 3201), RangeError);
  f = send(f, D, 'carrot', 'culled', 3200);
  const lot = lotOf(f, 'carrot', D);
  assert.equal(lot.leftG, 0);
  assert.equal(lot.sentG, 11_200);
  assert.deepEqual(
    lot.dispatches.map((d) => d.outletId),
    ['market', 'culled'],
  );
  assert.throws(() => send(f, D, 'carrot', 'market', 1), RangeError);
  assert.throws(() => send(f, D, 'kale', 'market', 100), RangeError, 'no such lot');
  assert.throws(() => send(f, '2026-12-23', 'carrot', 'nowhere', 100), RangeError);
  assert.throws(
    () =>
      addDispatch(f, { id: 'x', cropId: 'carrot', day: D, outletId: 'market', grams: 0, at: 1 }),
    RangeError,
  );
});

test('unsent lots are those with weight left, oldest first', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  f = pick(f, '2026-12-22', 'kale', 'b2', 4000, 0);
  f = pick(f, '2026-12-23', 'carrot', 'b1', 4000, 0);
  f = send(f, '2026-12-23', 'carrot', 'box', 4000);
  assert.deepEqual(
    unsentLots(f).map((l) => `${l.cropId} ${l.day}`),
    ['kale 2026-12-22', `carrot ${D}`],
  );
});

test('a pick that would leave a lot short of what was sent is refused', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  const first = f.picks[0];
  f = pick(f, D, 'carrot', 'b2', 5800);
  f = send(f, D, 'carrot', 'market', 12_000);
  assert.throws(() => removePick(f, first.id), RangeError);
  assert.throws(() => savePick(f, { ...first, grossG: 9000 }), RangeError);
  // Moving it to another crop empties this lot too.
  assert.throws(() => savePick(f, { ...first, cropId: 'kale' }), RangeError);
  const lighter = savePick(f, { ...first, grossG: 12_000 });
  assert.equal(lotOf(lighter, 'carrot', D).leftG, 2200);
  const moved = savePick(f, { ...first, bedId: 'b2' });
  assert.deepEqual(lotOf(moved, 'carrot', D).bedIds, ['b2']);
  assert.equal(f.picks[0].bedId, 'b1', 'the farm passed in is not changed');
});

test('a pick must weigh more than its crates and name things that exist', () => {
  const f = farmOf();
  assert.throws(() => pick(f, D, 'carrot', 'b1', 3600, 2), RangeError);
  assert.throws(() => pick(f, D, 'carrot', 'b1', 0), RangeError);
  assert.throws(() => pick(f, D, 'carrot', 'b1', 2_000_001), RangeError);
  assert.throws(() => pick(f, D, 'carrot', 'b9', 5000), RangeError);
  assert.throws(() => pick(f, D, 'beet', 'b1', 5000), RangeError);
  assert.throws(() => pick(f, D, 'carrot', 'b1', 5000, 100), RangeError);
  assert.throws(() => pick(f, 'yesterday', 'carrot', 'b1', 5000), RangeError);
  assert.throws(() => pick(f, D, 'carrot', 'b1', 5000.5), RangeError);
  const loose = pick(f, D, 'carrot', 'b1', 5000, 0, { containerId: null, tareG: 0 });
  assert.equal(lotOf(loose, 'carrot', D).netG, 5000);
});

test('dispatches can be corrected and removed', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  f = send(f, D, 'carrot', 'market', 8000);
  const d = f.dispatches[0];
  assert.throws(() => saveDispatch(f, { ...d, grams: 11_201 }), RangeError);
  f = saveDispatch(f, { ...d, grams: 11_200, outletId: 'box' });
  assert.equal(lotOf(f, 'carrot', D).leftG, 0);
  f = removeDispatch(f, d.id);
  assert.equal(lotOf(f, 'carrot', D).leftG, 11_200);
});

test('names and codes are checked when saved', () => {
  const f = farmOf();
  assert.throws(() => saveBed(f, bed('b3', 3000, { name: '  ' })), RangeError);
  assert.throws(() => saveBed(f, bed('b3', 3000, { name: 'bed B1' })), RangeError, 'same name');
  assert.throws(() => saveBed(f, bed('b3', 5)), RangeError);
  assert.throws(() => saveBed(f, bed('b3', 3000, { name: 'x'.repeat(41) })), RangeError);
  assert.throws(() => saveCrop(f, crop('cabbage', 'CAR')), RangeError, 'code taken');
  assert.throws(() => saveCrop(f, crop('cabbage', 'ca')), RangeError);
  assert.throws(() => saveCrop(f, crop('cabbage', 'CA-')), RangeError);
  const renamed = saveBed(f, bed('b1', 2500, { name: 'North 1' }));
  assert.equal(renamed.beds.length, 2);
  assert.equal(renamed.beds[0].lengthCm, 2500);
  assert.equal(
    saveBed(f, bed('b1', 3000)).beds[0].name,
    'Bed b1',
    'saving a bed under its own name is allowed',
  );
});

test('a code is suggested from the name and avoids taken ones', () => {
  assert.equal(suggestCode('Carrot', []), 'CAR');
  const second = suggestCode('carrot', ['CAR']);
  assert.match(second, /^C[A-Z]{2}$/);
  assert.notEqual(second, 'CAR');
  assert.equal(suggestCode('Bok choy', []), 'BOK');
  assert.equal(suggestCode('Ép', []), 'EPX');
  const all = suggestCode('Carrot', ['CAR', 'CRR', 'CRT', 'CAT', 'CRO']);
  assert.match(all, /^[A-Z0-9]{3}$/);
  assert.ok(!['CAR', 'CRR', 'CRT', 'CAT', 'CRO'].includes(all));
});

test('something in the records is retired, not deleted', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  f = send(f, D, 'carrot', 'market', 1000);
  f = removeBed(f, 'b1');
  assert.equal(f.beds.find((b) => b.id === 'b1').retired, true);
  f = removeBed(f, 'b2');
  assert.equal(
    f.beds.some((b) => b.id === 'b2'),
    false,
  );
  f = removeCrop(removeCrop(f, 'carrot'), 'kale');
  assert.deepEqual(
    f.crops.map((c) => [c.id, c.retired]),
    [['carrot', true]],
  );
  f = removeContainer(f, 'crate');
  assert.equal(f.containers[0].retired, true);
  f = removeOutlet(removeOutlet(f, 'market'), 'box');
  assert.equal(f.outlets.find((o) => o.id === 'market').retired, true);
  assert.equal(
    f.outlets.some((o) => o.id === 'box'),
    false,
  );
  assert.equal(lotOf(f, 'carrot', D).netG, 11_200, 'the records still read');
  // A retired bed takes no new picks.
  assert.throws(() => pick(f, D, 'carrot', 'b1', 5000), RangeError);
});

test('an empty farm has no lots', () => {
  assert.deepEqual(lotsOf(EMPTY_FARM), []);
});

test('a crop keeps its code once crates carry it', () => {
  const f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  assert.throws(() => saveCrop(f, crop('carrot', 'CRT')), RangeError);
  assert.equal(saveCrop(f, crop('carrot', 'CAR', { name: 'Carrots' })).crops[0].name, 'Carrots');
  assert.equal(
    saveCrop(f, crop('kale', 'KLE')).crops[1].code,
    'KLE',
    'a crop with no crates can still change',
  );
});
