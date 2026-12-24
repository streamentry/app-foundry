// Cases found by the independent review of 2026-12-24. Each was written to fail before its fix.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { backupText, parseBackup } from '../src/domain/backup.ts';
import { BOM, cell, dispatchesCSV, picksCSV } from '../src/domain/csv.ts';
import {
  MAX_LOT_GRAMS,
  addDispatch,
  removeBed,
  removeCrop,
  removePick,
  restoreBed,
  restoreCrop,
  saveBed,
  saveCrop,
  saveOutlet,
} from '../src/domain/farm.ts';
import { firstCrate, recentFirst } from '../src/domain/habits.ts';
import { findLots, lotOf, lotsOf } from '../src/domain/lots.ts';
import { EMPTY_LOG, LINES, planNudge, settleNudges, wakeNudges } from '../src/domain/nudges.ts';
import { seasonTotals } from '../src/domain/season.ts';
import { defaultUnits, parseSettings, regionOf } from '../src/domain/settings.ts';
import {
  MAX_GRAMS,
  ambiguousNumber,
  keptLength,
  keptWeight,
  lengthText,
  parseLength,
  parseWeight,
  weightText,
} from '../src/domain/weight.ts';
import { bedYields } from '../src/domain/yield.ts';
import { at, bed, farmOf, outlet, pick, send } from './kit.mjs';

const D = '2026-07-15';
const ALL = { unsent: true, bed: true, week: true, hour: 7 };
const UNITS = { weight: 'kg', length: 'm' };

test('a record opened and saved in another unit keeps its stored weight', () => {
  // 11.2 kg shown as pounds and typed back would be 11,199 g.
  const shown = weightText(11_200, 'lb');
  assert.notEqual(parseWeight(shown, 'lb'), 11_200);
  assert.equal(keptWeight(shown, 'lb', 11_200), 11_200);
  // 10 lb (4,536 g) shown as kilograms.
  assert.equal(keptWeight(weightText(4536, 'kg'), 'kg', 4536), 4536);
  // An edited text is what was typed.
  assert.equal(keptWeight('12', 'kg', 11_200), 12_000);
  assert.equal(keptWeight('', 'kg', 11_200), null);
  // A new record has nothing to keep.
  assert.equal(keptWeight('12', 'kg', null), 12_000);
});

test('a bed length survives being opened and saved', () => {
  assert.equal(lengthText(3025, 'm'), '30.25');
  assert.equal(parseLength(lengthText(3025, 'm'), 'm'), 3025);
  assert.equal(lengthText(3000, 'm'), '30');
  assert.equal(keptLength(lengthText(3025, 'ft'), 'ft', 3025), 3025);
  assert.equal(keptLength('31', 'm', 3025), 3100);
});

test('a comma that could mean thousands is not read as a decimal', () => {
  assert.equal(parseLength('1,000', 'ft'), null);
  assert.equal(parseWeight('1,250', 'kg'), null);
  assert.equal(ambiguousNumber('1,000'), true);
  assert.equal(ambiguousNumber('1,25'), false);
  // A decimal comma is still a decimal.
  assert.equal(parseWeight('1,5', 'kg'), 1500);
  assert.equal(parseWeight('0,125', 'kg'), 125);
  assert.equal(parseLength('1000', 'ft'), 30_480);
});

test('the first crate ever starts in the first container, not loose', () => {
  const f = farmOf();
  assert.deepEqual(firstCrate(f), { containerId: 'crate', count: 1 });
  // Once crates exist the last one decides, loose included.
  const loose = pick(f, D, 'carrot', 'b1', 5000, 0, { containerId: null, tareG: 0 });
  assert.equal(firstCrate(loose), null);
  const two = pick(f, D, 'carrot', 'b1', 13_000, 2);
  assert.deepEqual(firstCrate(two), { containerId: 'crate', count: 2 });
  // No container at all: loose.
  assert.equal(firstCrate({ ...f, containers: [] }), null);
});

test('a crate being corrected still offers its own retired crop and bed', () => {
  let f = pick(farmOf(), D, 'kale', 'b2', 5800);
  f = removeCrop(removeBed(f, 'b2'), 'kale');
  const crops = recentFirst(f.crops, f.picks, (p) => p.cropId, 'kale');
  assert.ok(crops.some((c) => c.id === 'kale'));
  assert.ok(!recentFirst(f.crops, f.picks, (p) => p.cropId).some((c) => c.id === 'kale'));
  assert.ok(recentFirst(f.beds, f.picks, (p) => p.bedId, 'b2').some((b) => b.id === 'b2'));
});

test('a retired item stays retired when edited and comes back only when restored', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  f = removeBed(f, 'b1');
  const retired = f.beds.find((b) => b.id === 'b1');
  assert.equal(retired.retired, true);
  f = saveBed(f, { ...retired, name: 'North one' }, D);
  assert.equal(f.beds.find((b) => b.id === 'b1').retired, true);
  f = restoreBed(f, 'b1');
  assert.equal(f.beds.find((b) => b.id === 'b1').retired, false);
  // A name taken meanwhile blocks the restore instead of making two beds of one name.
  let g = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  g = removeBed(g, 'b1');
  g = saveBed(g, bed('b9', 1000, { name: 'Bed b1' }), D);
  assert.throws(() => restoreBed(g, 'b1'), /already/);
});

test('a code held by a deleted crop says so', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  f = removeCrop(f, 'carrot');
  assert.throws(
    () => saveCrop(f, { id: 'c2', name: 'Carrots', code: 'CAR', retired: false, createdAt: 2 }),
    /deleted crop carrot/i,
  );
  f = restoreCrop(f, 'carrot');
  assert.equal(f.crops.find((c) => c.id === 'carrot').retired, false);
});

test('a whole lot heavier than one scale reading can be sent', () => {
  let f = farmOf();
  for (let i = 0; i < 3; i += 1)
    f = pick(f, D, 'carrot', 'b1', MAX_GRAMS, 0, {
      containerId: null,
      tareG: 0,
    });
  const lot = lotOf(f, 'carrot', D);
  assert.equal(lot.leftG, 3 * MAX_GRAMS);
  f = send(f, D, 'carrot', 'market', lot.leftG);
  assert.equal(lotOf(f, 'carrot', D).leftG, 0);
  assert.equal(parseWeight(weightText(lot.leftG, 'kg'), 'kg', MAX_LOT_GRAMS), lot.leftG);
  assert.equal(parseWeight('99999999', 'kg'), null);
});

test('removing a crate from a partly sent lot says what is in the way', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  const id = f.picks[0].id;
  f = send(f, D, 'carrot', 'market', 5000);
  assert.throws(() => removePick(f, id), /already sent/i);
  assert.throws(() => send(f, D, 'carrot', 'market', 9000), /less than that left/);
});

test('the note about a part-sent lot does not say none of it was sent', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 22_800);
  f = send(f, D, 'carrot', 'market', 17_800);
  for (const line of LINES.unsent) assert.ok(!/none of it/i.test(line), line);
  for (const line of LINES.week) assert.ok(!/most of the crates/i.test(line), line);
  const n = planNudge({
    farm: f,
    prefs: { ...ALL, bed: false, week: false },
    now: at(D, 16),
    lastOpenAt: at(D, 16),
    log: EMPTY_LOG,
    units: UNITS,
  });
  assert.match(n.body, /3\.2 kg/);
});

test('a bed picked every day is not described as "every 1 days"', () => {
  let f = farmOf();
  for (const d of ['2026-07-10', '2026-07-11', '2026-07-12', '2026-07-13'])
    f = pick(f, d, 'carrot', 'b1', 13_000);
  for (const d of ['2026-07-10', '2026-07-11', '2026-07-12', '2026-07-13'])
    f = send(f, d, 'carrot', 'market', 11_200);
  const seen = new Set();
  let log = EMPTY_LOG;
  for (let i = 0; i < LINES.bed.length; i += 1) {
    const n = planNudge({
      farm: f,
      prefs: { ...ALL, unsent: false, week: false },
      now: at('2026-07-13', 16),
      lastOpenAt: at('2026-07-13', 16),
      log,
      units: UNITS,
    });
    assert.ok(n, 'a bed note is planned');
    assert.ok(!/\b1 days\b/.test(n.body), n.body);
    seen.add(n.body);
    log = {
      ...log,
      history: [...log.history, { kind: 'bed', line: n.line, at: at('2026-07-01', 7) }],
    };
  }
  assert.equal(seen.size, LINES.bed.length);
});

test('ignored notes never switch the notes off for good', () => {
  const f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  const last = { kind: 'unsent', line: 0, at: at(D, 7) };
  const prefs = { ...ALL, week: false };
  const plan = (ignored) =>
    planNudge({
      farm: f,
      prefs,
      now: at(D, 16),
      lastOpenAt: at(D, 16),
      log: { planned: null, history: [last], ignored },
      units: UNITS,
    });
  // Longest wait is 16 days, which is past the 14 days a lot stays worth mentioning: use the week note.
  const weekly = planNudge({
    farm: f,
    prefs: { ...ALL, unsent: false, bed: false },
    now: at(D, 16),
    lastOpenAt: at(D, 16),
    log: { planned: null, history: [last], ignored: 9 },
    units: UNITS,
  });
  assert.ok(weekly === null || weekly.at >= at('2026-07-31', 0));
  assert.ok(plan(2));
  // Opening the app later, for any reason, starts the count again.
  const woken = wakeNudges({ planned: null, history: [last], ignored: 3 });
  assert.equal(woken.ignored, 0);
  const late = settleNudges({ planned: null, history: [last], ignored: 3 }, at('2026-08-20', 9), {
    opened: true,
    held: false,
  });
  assert.equal(late.ignored, 2, 'a late opening eases the count instead of leaving it stuck');
});

test('units start from the region of the device, once', () => {
  assert.equal(regionOf('en-US'), 'US');
  assert.equal(regionOf('en_GB'), 'GB');
  assert.equal(regionOf('es-419'), null);
  assert.equal(regionOf('zh-Hant-TW'), 'TW');
  assert.equal(regionOf('en'), null);
  assert.deepEqual(defaultUnits('US'), { weight: 'lb', length: 'ft' });
  assert.deepEqual(defaultUnits('LR'), { weight: 'lb', length: 'ft' });
  assert.deepEqual(defaultUnits('MM'), { weight: 'lb', length: 'ft' });
  assert.deepEqual(defaultUnits('GB'), { weight: 'kg', length: 'm' });
  assert.deepEqual(defaultUnits(null), { weight: 'kg', length: 'm' });
  assert.equal(parseSettings(null, 'US').weight, 'lb');
  assert.equal(parseSettings(null, 'US').length, 'ft');
  // A saved choice wins over the region.
  assert.equal(parseSettings('{"weight":"kg","length":"m"}', 'US').weight, 'kg');
  assert.equal(parseSettings('{"weight":"kg","length":"m"}', 'US').length, 'm');
});

test('a longer bed next year does not change this year', () => {
  let f = farmOf();
  f = pick(f, '2026-07-15', 'carrot', 'b1', 13_000);
  const before = bedYields(f, 2026).find((y) => y.bedId === 'b1');
  assert.equal(before.lengthCm, 3000);
  f = saveBed(f, { ...f.beds.find((b) => b.id === 'b1'), lengthCm: 6000 }, '2027-03-01');
  f = pick(f, '2027-07-15', 'carrot', 'b1', 13_000, 1, { bedCm: 6000 });
  const y26 = bedYields(f, 2026).find((y) => y.bedId === 'b1');
  const y27 = bedYields(f, 2027).find((y) => y.bedId === 'b1');
  assert.equal(y26.lengthCm, 3000);
  assert.equal(y26.gramsPerMetre, before.gramsPerMetre);
  assert.equal(y27.lengthCm, 6000);
  // A correction made in the same season applies to that season.
  let g = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000, 1, { bedCm: 3000 });
  g = saveBed(g, { ...g.beds.find((b) => b.id === 'b1'), lengthCm: 2000 }, '2026-08-01');
  assert.equal(bedYields(g, 2026).find((y) => y.bedId === 'b1').lengthCm, 2000);
});

test('a destination that changes kind keeps last year under the old kind', () => {
  let f = pick(farmOf(), '2026-07-15', 'carrot', 'b1', 13_000);
  f = send(f, '2026-07-15', 'carrot', 'market', 5000);
  f = saveOutlet(f, { ...outlet('market', 'restaurant') }, '2027-02-01');
  assert.equal(seasonTotals(f, 2026).byKind.market, 5000);
  assert.equal(seasonTotals(f, 2026).byKind.restaurant, 0);
  f = pick(f, '2027-07-15', 'carrot', 'b1', 13_000);
  f = send(f, '2027-07-15', 'carrot', 'market', 4000, { kind: 'restaurant' });
  assert.equal(seasonTotals(f, 2027).byKind.restaurant, 4000);
  assert.match(dispatchesCSV(f, 'kg'), /2026-07-15,market,market,5/);
});

test('a backup keeps the length and kind recorded with each entry, and old backups still load', () => {
  let f = pick(farmOf(), D, 'carrot', 'b1', 13_000, 1, { bedCm: 3000 });
  f = send(f, D, 'carrot', 'market', 5000, { kind: 'market' });
  const back = parseBackup(backupText(f, new Date(0)));
  assert.equal(back.picks[0].bedCm, 3000);
  assert.equal(back.dispatches[0].kind, 'market');
  const old = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  assert.equal(parseBackup(backupText(old, new Date(0))).picks[0].bedCm, undefined);
  const bad = JSON.parse(backupText(f, new Date(0)));
  bad.farm.picks[0].bedCm = -4;
  assert.throws(() => parseBackup(JSON.stringify(bad)), RangeError);
  const worse = JSON.parse(backupText(f, new Date(0)));
  worse.farm.dispatches[0].kind = 'moon';
  assert.throws(() => parseBackup(JSON.stringify(worse)), RangeError);
});

test('a time far outside any calendar is refused in a backup', () => {
  const f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  for (const when of [1e300, 8.64e15 + 1, -1, 1.5e14]) {
    const doc = JSON.parse(backupText(f, new Date(0)));
    doc.farm.picks[0].at = when;
    assert.throws(() => parseBackup(JSON.stringify(doc)), RangeError, String(when));
  }
});

test('the CSV opens cleanly where the list separator is a semicolon, and in Excel', () => {
  assert.equal(cell('a;=1+1'), '"a;=1+1"');
  assert.equal(cell('Café; north'), '"Café; north"');
  assert.equal(cell(' padded'), '" padded"');
  const f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  assert.ok(picksCSV(f, 'kg').startsWith(BOM));
  assert.ok(dispatchesCSV(f, 'kg').startsWith(BOM));
  assert.equal(BOM, '\uFEFF');
});

test('lots are found by code, crop, bed or destination', () => {
  let f = farmOf();
  f = pick(f, '2026-07-10', 'carrot', 'b1', 13_000);
  f = send(f, '2026-07-10', 'carrot', 'restaurant', 11_200);
  f = pick(f, '2026-07-15', 'carrot', 'b2', 13_000);
  f = pick(f, '2026-07-15', 'kale', 'b2', 5800);
  f = send(f, '2026-07-15', 'kale', 'market', 4000);
  const keys = (found) => found.map((l) => `${l.cropId} ${l.day}`);
  assert.equal(findLots(f, {}).length, lotsOf(f).length);
  assert.deepEqual(keys(findLots(f, { query: 'car-0710' })), ['carrot 2026-07-10']);
  assert.deepEqual(keys(findLots(f, { query: 'CAR 0710' })), ['carrot 2026-07-10']);
  assert.deepEqual(keys(findLots(f, { query: 'kal' })), ['kale 2026-07-15']);
  assert.deepEqual(keys(findLots(f, { query: 'bed b1' })), ['carrot 2026-07-10']);
  assert.deepEqual(keys(findLots(f, { query: '0715' })), ['carrot 2026-07-15', 'kale 2026-07-15']);
  assert.deepEqual(keys(findLots(f, { outletId: 'restaurant' })), ['carrot 2026-07-10']);
  assert.deepEqual(keys(findLots(f, { outletId: 'restaurant', query: 'kale' })), []);
  // The kale weighed 4 kg net and all of it went to market.
  assert.deepEqual(keys(findLots(f, { unsentOnly: true })), ['carrot 2026-07-15']);
  assert.deepEqual(findLots(f, { query: 'zzz' }), []);
});

test('adding to the log past what a send allows is still refused', () => {
  const f = pick(farmOf(), D, 'carrot', 'b1', 13_000);
  assert.throws(
    () =>
      addDispatch(f, {
        id: 'x',
        cropId: 'carrot',
        day: D,
        outletId: 'market',
        grams: MAX_LOT_GRAMS + 1,
        at: 1,
      }),
    RangeError,
  );
});
