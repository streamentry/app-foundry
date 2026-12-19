import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cToF10,
  deltaCToF10,
  deltaFToC10,
  displayTenths,
  divRound,
  formatTenths,
  fToC10,
  parseDelta,
  parseTemp,
  parseTenths,
  spokenTenths,
  toDisplayDelta,
  toDisplayTemp,
  wrapNegative,
} from '../src/domain/units.ts';
import {
  computeResults,
  groupBySite,
  matchesQuery,
  resultFor,
  summarizeEquipment,
  visitsFor,
} from '../src/domain/calc.ts';
import {
  EMPTY_READING,
  NO_TARGETS,
  assertDateKey,
  compareVisitsNewestFirst,
  makeEquipment,
  makeTargets,
  makeVisit,
  newId,
} from '../src/domain/model.ts';
import {
  EMPTY_READING_TEXT,
  EMPTY_TARGETS_TEXT,
  parseAdded,
  parseReadingText,
  parseTargetsText,
  targetsToText,
  tempToText,
} from '../src/domain/input.ts';
import { visitShareText } from '../src/domain/share.ts';

const reading = (over = {}) => ({ ...EMPTY_READING, ...over });
const targets = {
  superheat: { target: 120, tolerance: 50 },
  subcooling: { target: 100, tolerance: 30 },
  split: { min: 160, max: 220 },
};
const equipment = (over = {}) =>
  makeEquipment({
    id: 'e1',
    site: 'Maple Street',
    name: 'Upstairs AC',
    make: 'Acme',
    model: 'X-1',
    serial: 'S123',
    kind: 'splitAC',
    refrigerant: 'R-410A',
    metering: 'txv',
    filterSize: '16x25x1',
    locationNote: 'Attic',
    targets,
    ...over,
  });
const visit = (over = {}) =>
  makeVisit({
    id: 'v1',
    equipmentId: 'e1',
    visitedOn: '2026-12-05',
    reading: reading({
      suctionSat: 410,
      suctionLine: 520,
      liquidSat: 1050,
      liquidLine: 960,
      returnAir: 780,
      supplyAir: 600,
    }),
    addedTenths: null,
    addedUnit: 'oz',
    notes: '',
    targets,
    ...over,
  });

test('integer division rounds half away from zero', () => {
  assert.equal(divRound(5, 2), 3);
  assert.equal(divRound(-5, 2), -3);
  assert.equal(divRound(7, 3), 2);
  assert.equal(divRound(8, 3), 3);
  assert.equal(divRound(-8, 3), -3);
  assert.equal(divRound(0, 7), 0);
  assert.throws(() => divRound(1.5, 2), RangeError);
});

test('Fahrenheit and Celsius conversions are exact at known points and round-trip', () => {
  assert.equal(cToF10(0), 320);
  assert.equal(cToF10(1000), 2120);
  assert.equal(cToF10(-400), -400);
  assert.equal(cToF10(111), 520);
  assert.equal(cToF10(1), 322);
  assert.equal(fToC10(320), 0);
  assert.equal(fToC10(520), 111);
  assert.equal(fToC10(410), 50);
  assert.equal(fToC10(-400), -400);
  for (let c = -511; c <= 1489; c += 1) assert.equal(fToC10(cToF10(c)), c, `round trip ${c}`);
  assert.equal(deltaFToC10(110), 61);
  assert.equal(deltaCToF10(61), 110);
  assert.equal(toDisplayTemp(520, 'F'), 520);
  assert.equal(toDisplayTemp(520, 'C'), 111);
  assert.equal(toDisplayDelta(110, 'C'), 61);
});

test('tenths format as exact text with a true minus for display', () => {
  assert.equal(formatTenths(415), '41.5');
  assert.equal(formatTenths(-20), '-2.0');
  assert.equal(formatTenths(0), '0.0');
  assert.equal(formatTenths(-5), '-0.5');
  assert.equal(displayTenths(-20), '−2.0');
  assert.equal(spokenTenths(-20), 'minus 2.0');
  assert.equal(wrapNegative(-30), '(−3.0)');
  assert.equal(wrapNegative(30), '3.0');
  assert.throws(() => formatTenths(1.5), RangeError);
});

test('number entry is strict and accepts both decimal separators', () => {
  assert.equal(parseTenths(''), null);
  assert.equal(parseTenths('   '), null);
  assert.equal(parseTenths('41'), 410);
  assert.equal(parseTenths('41.5'), 415);
  assert.equal(parseTenths('41,5'), 415);
  assert.equal(parseTenths('-3.2'), -32);
  assert.equal(parseTenths('−3.2'), -32);
  assert.equal(parseTenths('-0'), 0);
  assert.ok(Object.is(parseTenths('-0'), 0));
  assert.equal(parseTenths('41.'), 410);
  for (const bad of [
    '1e2',
    '41.55',
    '1,234.5',
    '4 1',
    'abc',
    '--3',
    '+5',
    '41.5.2',
    '12345',
    '.5',
    '0x10',
  ]) {
    assert.throws(() => parseTenths(bad), RangeError, bad);
  }
});

test('temperatures are range-checked in the display unit and stored as Fahrenheit tenths', () => {
  assert.equal(parseTemp('52', 'F'), 520);
  assert.equal(parseTemp('11.1', 'C'), 520);
  assert.equal(parseTemp('-40', 'C'), -400);
  assert.equal(parseTemp('', 'C'), null);
  assert.equal(parseTemp('300', 'F'), 3000);
  assert.equal(parseTemp('-60', 'F'), -600);
  assert.throws(() => parseTemp('300.1', 'F'), /from .*60\.0 to 300\.0/);
  assert.throws(() => parseTemp('-60.1', 'F'), RangeError);
  assert.equal(parseTemp('148.9', 'C'), 3000);
  assert.throws(() => parseTemp('149', 'C'), /°C/);
  assert.equal(parseTemp('-51.1', 'C'), -600);
  assert.throws(() => parseTemp('-51.2', 'C'), RangeError);
});

test('target deltas are range-checked and converted by multiplying, not by adding 32', () => {
  assert.equal(parseDelta('12', 'F'), 120);
  assert.equal(parseDelta('6.7', 'C'), 121);
  assert.equal(parseDelta('', 'F'), null);
  assert.equal(parseDelta('5', 'F', 0, 500), 50);
  assert.throws(() => parseDelta('51', 'F', 0, 500), RangeError);
  assert.throws(() => parseDelta('-1', 'F', 0, 500), RangeError);
  assert.throws(() => parseDelta('150.1', 'F'), RangeError);
});

test('superheat, subcooling and split match hand calculation', () => {
  const results = computeResults(visit().reading, targets, 'F');
  const sh = resultFor(results, 'superheat');
  const sc = resultFor(results, 'subcooling');
  const sp = resultFor(results, 'split');
  assert.equal(sh.shown, 110);
  assert.equal(sh.working, '52.0 − 41.0 = 11.0 °F');
  assert.equal(sc.shown, 90);
  assert.equal(sc.working, '105.0 − 96.0 = 9.0 °F');
  assert.equal(sp.shown, 180);
  assert.equal(sp.working, '78.0 − 60.0 = 18.0 °F');
  assert.equal(sh.formula, 'Superheat = suction line temp − suction saturation temp');
  assert.equal(sc.formula, 'Subcooling = liquid saturation temp − liquid line temp');
  assert.equal(sp.formula, 'Split = return air temp − supply air temp');
  assert.deepEqual([sh.status, sc.status, sp.status], ['within', 'within', 'within']);
  assert.equal(sh.targetText, 'Target 12.0 ± 5.0 °F');
  assert.equal(sp.targetText, 'Target 16.0 to 22.0 °F');
  assert.match(sh.spoken, /Superheat 11\.0 degrees Fahrenheit, within target/);
});

test('status words follow the user target tolerance at every boundary', () => {
  const sh = (suctionLine) =>
    resultFor(computeResults(reading({ suctionSat: 410, suctionLine }), targets, 'F'), 'superheat');
  assert.equal(sh(410 + 69).status, 'low');
  assert.equal(sh(410 + 70).status, 'within');
  assert.equal(sh(410 + 170).status, 'within');
  assert.equal(sh(410 + 171).status, 'high');
  assert.equal(sh(410 + 69).word, 'LOW');
  assert.equal(sh(410 + 171).word, 'HIGH');
  const sp = (returnAir) =>
    resultFor(computeResults(reading({ returnAir, supplyAir: 600 }), targets, 'F'), 'split');
  assert.equal(sp(600 + 159).status, 'low');
  assert.equal(sp(600 + 160).status, 'within');
  assert.equal(sp(600 + 220).status, 'within');
  assert.equal(sp(600 + 221).status, 'high');
  const sc = (liquidLine) =>
    resultFor(computeResults(reading({ liquidSat: 1050, liquidLine }), targets, 'F'), 'subcooling');
  assert.equal(sc(1050 - 69).status, 'low');
  assert.equal(sc(1050 - 130).status, 'within');
  assert.equal(sc(1050 - 131).status, 'high');
});

test('no target set and negative results still show the number and its working', () => {
  const r = resultFor(
    computeResults(reading({ suctionSat: 410, suctionLine: 400 }), NO_TARGETS, 'F'),
    'superheat',
  );
  assert.equal(r.shown, -10);
  assert.equal(r.status, 'noTarget');
  assert.equal(r.word, 'NO TARGET SET');
  assert.equal(r.targetText, null);
  assert.equal(r.working, '40.0 − 41.0 = −1.0 °F');
  const neg = resultFor(
    computeResults(reading({ suctionSat: -30, suctionLine: 520 }), NO_TARGETS, 'F'),
    'superheat',
  );
  assert.equal(neg.working, '52.0 − (−3.0) = 55.0 °F');
});

test('a partly filled check computes only the results whose inputs are present', () => {
  const results = computeResults(
    reading({ suctionLine: 520, liquidSat: 1050, returnAir: 780 }),
    targets,
    'F',
  );
  const [sh, sc, sp] = ['superheat', 'subcooling', 'split'].map((m) => resultFor(results, m));
  assert.equal(sh.shown, null);
  assert.equal(sh.needs, '— needs suction sat temp');
  assert.equal(sc.needs, '— needs liquid line temp');
  assert.equal(sp.needs, '— needs supply air temp');
  assert.equal(sh.status, 'needsInput');
  assert.equal(sh.working, null);
  const empty = computeResults(EMPTY_READING, targets, 'F');
  assert.equal(resultFor(empty, 'superheat').needs, '— needs suction sat + line temp');
  assert.equal(resultFor(empty, 'subcooling').needs, '— needs liquid sat + line temp');
  assert.equal(resultFor(empty, 'split').needs, '— needs return + supply air temp');
  const lineOnly = resultFor(
    computeResults(reading({ suctionSat: 410 }), targets, 'F'),
    'superheat',
  );
  assert.equal(lineOnly.needs, '— needs suction line temp');
});

test('Celsius display subtracts the displayed numbers so the working always adds up', () => {
  const sh = resultFor(computeResults(visit().reading, targets, 'C'), 'superheat');
  assert.equal(sh.working, '11.1 − 5.0 = 6.1 °C');
  assert.equal(sh.shown, 61);
  assert.equal(sh.targetText, 'Target 6.7 ± 2.8 °C');
  assert.equal(sh.status, 'within');
  for (let a = 380; a <= 700; a += 7) {
    for (let b = 350; b <= 450; b += 3) {
      const r = resultFor(
        computeResults(reading({ suctionLine: a, suctionSat: b }), NO_TARGETS, 'C'),
        'superheat',
      );
      assert.equal(r.shown, fToC10(a) - fToC10(b));
    }
  }
});

test('computing results never mutates its inputs', () => {
  const frozen = Object.freeze({ ...visit().reading });
  const frozenTargets = Object.freeze({ ...targets });
  assert.doesNotThrow(() => computeResults(frozen, frozenTargets, 'C'));
  assert.equal(frozen.suctionLine, 520);
});

test('equipment and visit constructors validate every field', () => {
  assert.equal(equipment().name, 'Upstairs AC');
  assert.throws(() => equipment({ name: '   ' }), /required/);
  assert.throws(() => equipment({ name: 'x'.repeat(81) }), RangeError);
  assert.throws(() => equipment({ id: 'bad id!' }), RangeError);
  assert.throws(() => equipment({ kind: 'boiler' }), RangeError);
  assert.throws(() => equipment({ metering: 'magic' }), RangeError);
  assert.equal(equipment({ name: ' A\u0007B ' }).name, 'AB');
  assert.throws(() => visit({ reading: EMPTY_READING }), /at least one temperature/);
  assert.throws(() => visit({ reading: reading({ suctionSat: 41.5 }) }), RangeError);
  assert.throws(() => visit({ reading: reading({ suctionSat: 99999 }) }), RangeError);
  assert.throws(() => visit({ visitedOn: '2026-02-30' }), RangeError);
  assert.throws(() => visit({ addedTenths: -1 }), RangeError);
  assert.throws(() => visit({ addedTenths: 100001 }), RangeError);
  assert.throws(() => visit({ addedUnit: 'lb' }), RangeError);
  assert.equal(visit({ addedTenths: 85, addedUnit: 'g' }).addedTenths, 85);
  assert.throws(() => makeTargets({ ...NO_TARGETS, split: { min: 200, max: 100 } }), /minimum/);
  assert.throws(
    () => makeTargets({ ...NO_TARGETS, superheat: { target: 100, tolerance: -1 } }),
    RangeError,
  );
  assert.throws(
    () => makeTargets({ ...NO_TARGETS, subcooling: { target: 5000, tolerance: 10 } }),
    RangeError,
  );
  assert.equal(assertDateKey('2028-02-29'), '2028-02-29');
  assert.match(
    newId('eq', 1000, () => 0.5),
    /^eq_[a-z0-9]+$/,
  );
});

test('summaries use the newest visit and its own target snapshot; groups sort by site', () => {
  const e1 = equipment();
  const e2 = equipment({ id: 'e2', name: 'Annex', site: '' });
  const e3 = equipment({ id: 'e3', name: 'Barn', site: 'Alder Farm' });
  const older = visit({ id: 'v1', visitedOn: '2026-11-01' });
  const newer = visit({
    id: 'v2',
    visitedOn: '2026-12-05',
    targets: NO_TARGETS,
    reading: reading({ suctionSat: 400, suctionLine: 500 }),
  });
  const sameDayLater = visit({
    id: 'v3',
    visitedOn: '2026-12-05',
    reading: reading({ suctionSat: 400, suctionLine: 450 }),
  });
  const summaries = summarizeEquipment([e1, e2, e3], [older, newer, sameDayLater], 'F');
  assert.equal(summaries[0].visitCount, 3);
  assert.equal(summaries[0].lastVisit.id, 'v3');
  assert.equal(summaries[0].superheat.shown, 50);
  assert.equal(summaries[0].superheat.status, 'low');
  assert.equal(summaries[0].subcooling.status, 'needsInput');
  assert.equal(summaries[1].lastVisit, null);
  assert.equal(summaries[1].superheat, null);
  assert.deepEqual(
    visitsFor('e1', [older, newer, sameDayLater]).map((v) => v.id),
    ['v3', 'v2', 'v1'],
  );
  assert.ok(compareVisitsNewestFirst(newer, older) < 0);
  const groups = groupBySite(summaries);
  assert.deepEqual(
    groups.map((g) => g.site),
    ['Alder Farm', 'Maple Street', 'No site'],
  );
  assert.equal(groups[2].items[0].equipment.name, 'Annex');
  assert.ok(
    matchesQuery(e1, 'acme') &&
      matchesQuery(e1, 's123') &&
      matchesQuery(e1, 'maple') &&
      matchesQuery(e1, ''),
  );
  assert.ok(!matchesQuery(e1, 'zzz'));
  const filtered = summaries.filter((s) => matchesQuery(s.equipment, 'upstairs'));
  assert.deepEqual(
    groupBySite(filtered).map((g) => [g.site, g.items.map((i) => i.equipment.name)]),
    [['Maple Street', ['Upstairs AC']]],
  );
  assert.deepEqual(
    groupBySite(summaries.filter((s) => matchesQuery(s.equipment, '  MAPLE '))).map((g) => g.site),
    ['Maple Street'],
  );
  assert.deepEqual(
    groupBySite(summaries.filter((s) => matchesQuery(s.equipment, 's123'))).map((g) => g.site),
    ['Alder Farm', 'Maple Street', 'No site'],
  );
  assert.deepEqual(groupBySite(summaries.filter((s) => matchesQuery(s.equipment, 'nothing'))), []);
});

test('typed readings parse field by field and never coerce a bad value', () => {
  const ok = parseReadingText(
    { ...EMPTY_READING_TEXT, suctionSat: '41', suctionLine: '52,5' },
    'F',
  );
  assert.equal(ok.canSave, true);
  assert.equal(ok.reading.suctionLine, 525);
  assert.deepEqual(ok.errors, {});
  assert.equal(parseReadingText(EMPTY_READING_TEXT, 'F').canSave, false);
  const bad = parseReadingText(
    { ...EMPTY_READING_TEXT, suctionSat: '41', liquidSat: '1e3', returnAir: '999' },
    'F',
  );
  assert.equal(bad.canSave, false);
  assert.ok(bad.errors.liquidSat && bad.errors.returnAir);
  assert.equal(bad.errors.suctionSat, undefined);
  assert.equal(bad.reading.liquidSat, null);
  assert.equal(tempToText(520, 'F'), '52.0');
  assert.equal(tempToText(520, 'C'), '11.1');
  assert.equal(tempToText(null, 'C'), '');
  assert.deepEqual(parseAdded(''), { tenths: null, error: null });
  assert.deepEqual(parseAdded('8.5'), { tenths: 85, error: null });
  assert.ok(parseAdded('-1').error);
  assert.ok(parseAdded('abc').error);
  assert.ok(parseAdded('10000.1').error);
});

test('typed targets need both halves, a sensible range and survive a unit round trip', () => {
  const full = parseTargetsText(
    {
      superheatTarget: '12',
      superheatTol: '5',
      subcoolingTarget: '10',
      subcoolingTol: '3',
      splitMin: '16',
      splitMax: '22',
    },
    'F',
  );
  assert.equal(full.valid, true);
  assert.deepEqual(full.targets, {
    superheat: { target: 120, tolerance: 50 },
    subcooling: { target: 100, tolerance: 30 },
    split: { min: 160, max: 220 },
  });
  assert.deepEqual(parseTargetsText(EMPTY_TARGETS_TEXT, 'F').targets, NO_TARGETS);
  assert.ok(
    parseTargetsText({ ...EMPTY_TARGETS_TEXT, superheatTarget: '12' }, 'F').errors.superheatTol,
  );
  assert.ok(
    parseTargetsText({ ...EMPTY_TARGETS_TEXT, superheatTol: '5' }, 'F').errors.superheatTarget,
  );
  assert.ok(parseTargetsText({ ...EMPTY_TARGETS_TEXT, splitMin: '16' }, 'F').errors.splitMax);
  assert.ok(
    parseTargetsText({ ...EMPTY_TARGETS_TEXT, splitMin: '22', splitMax: '16' }, 'F').errors
      .splitMin,
  );
  assert.ok(
    parseTargetsText({ ...EMPTY_TARGETS_TEXT, subcoolingTarget: '10', subcoolingTol: '60' }, 'F')
      .errors.subcoolingTol,
  );
  assert.ok(
    parseTargetsText({ ...EMPTY_TARGETS_TEXT, subcoolingTarget: 'x', subcoolingTol: '2' }, 'F')
      .errors.subcoolingTarget,
  );
  assert.deepEqual(targetsToText(full.targets, 'F'), {
    superheatTarget: '12.0',
    superheatTol: '5.0',
    subcoolingTarget: '10.0',
    subcoolingTol: '3.0',
    splitMin: '16.0',
    splitMax: '22.0',
  });
  const inC = targetsToText(full.targets, 'C');
  assert.equal(inC.superheatTarget, '6.7');
  assert.equal(parseTargetsText(inC, 'C').valid, true);
});

test('share text carries every figure with its formula and the working', () => {
  const text = visitShareText(equipment(), visit({ addedTenths: 85, notes: 'Cleaned coil' }), 'F');
  for (const part of [
    'CoilNote check: Upstairs AC (Maple Street)',
    'Date: 2026-12-05',
    'Split AC · R-410A · TXV / EEV',
    'Superheat: 11.0 °F  WITHIN TARGET',
    'Superheat = suction line temp − suction saturation temp',
    '52.0 − 41.0 = 11.0 °F',
    'Subcooling: 9.0 °F  WITHIN TARGET',
    'Temperature split: 18.0 °F',
    'Refrigerant added: 8.5 oz',
    'Notes: Cleaned coil',
  ])
    assert.ok(text.includes(part), part);
  assert.ok(!/undercharged|overcharged|diagnos/i.test(text));
  const partial = visitShareText(
    equipment(),
    visit({ reading: reading({ suctionLine: 520 }) }),
    'C',
  );
  assert.ok(partial.includes('— needs suction sat temp'));
});
