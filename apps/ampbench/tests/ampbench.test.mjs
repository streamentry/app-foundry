import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  awgCircularMils,
  awgDiameterInches,
  awgLabel,
  csvCell,
  formatExact,
  formatSig,
  makeBackup,
  makeSaved,
  makeSheet,
  newId,
  parseBackup,
  parseConductorSize,
  parseNumber,
  readPositive,
  sheetToText,
  solveAwg,
  solveOhm,
  solveVDrop,
  summarizeSheets,
  filterSheets,
  suggestTitle,
  toCSV,
  workingLines,
  K_DEFAULTS,
  MM2_PER_CMIL,
} from '../src/domain/index.ts';

const near = (actual, expected, tolerance, message) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message ?? ''} ${actual} vs ${expected}`);
const within = (actual, expected, fraction) =>
  near(actual, expected, Math.abs(expected) * fraction);

const vd = (over = {}) =>
  solveVDrop({
    system: 'single',
    material: 'copper',
    k: '12.9',
    sizeMode: 'size',
    size: '2',
    cm: '',
    lengthUnit: 'ft',
    length: '200',
    current: '100',
    voltage: '240',
    limit: '',
    ...over,
  });
const out = (result, symbol) => {
  assert.equal(result.status, 'ok', JSON.stringify(result));
  return result.calculation.outputs.find((o) => o.symbol === symbol);
};

test('number parsing is strict and locale tolerant', () => {
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('  '), null);
  assert.equal(parseNumber('12.5'), 12.5);
  assert.equal(parseNumber('12,5'), 12.5);
  assert.equal(parseNumber('.5'), 0.5);
  assert.equal(parseNumber('-3'), -3);
  for (const bad of [
    '1e3',
    'abc',
    '1,234.5',
    '1,2,3',
    'Infinity',
    'NaN',
    '--1',
    '1 2',
    '0x10',
    '12.5.1',
  ]) {
    assert.throws(() => parseNumber(bad), RangeError, bad);
  }
  assert.equal(readPositive('').value, null);
  assert.equal(readPositive('').error, null);
  assert.match(readPositive('0').error, /greater than zero/);
  assert.match(readPositive('-4').error, /greater than zero/);
  assert.match(readPositive('2e9').error ?? 'x', /./);
  assert.match(readPositive('5000000000').error, /too large/);
  assert.match(readPositive('abc').error, /number/);
  assert.equal(readPositive('7,5').value, 7.5);
});

test('three significant figures with the exact value kept', () => {
  assert.equal(formatSig(7.77444469750219), '7.77');
  assert.equal(formatSig(12), '12');
  assert.equal(formatSig(1200), '1200');
  assert.equal(formatSig(12345), '12300');
  assert.equal(formatSig(0.000123456), '0.000123');
  assert.equal(formatSig(9.996), '10');
  assert.equal(formatSig(0), '0');
  assert.equal(formatSig(-4.567), '-4.57');
  assert.equal(formatExact(7.77444469750219), '7.774444698');
  assert.throws(() => formatSig(Infinity), RangeError);
  assert.throws(() => formatSig(NaN), RangeError);
});

test("Ohm's law: every pair solves both unknowns with the formula shown", () => {
  const cases = [
    [
      { v: '120', i: '10' },
      { R: 12, P: 1200 },
    ],
    [
      { v: '120', r: '12' },
      { I: 10, P: 1200 },
    ],
    [
      { v: '120', p: '1200' },
      { I: 10, R: 12 },
    ],
    [
      { i: '10', r: '12' },
      { V: 120, P: 1200 },
    ],
    [
      { i: '10', p: '1200' },
      { V: 120, R: 12 },
    ],
    [
      { r: '12', p: '1200' },
      { V: 120, I: 10 },
    ],
  ];
  for (const [entered, expected] of cases) {
    const result = solveOhm({ v: '', i: '', r: '', p: '', ...entered });
    assert.equal(result.status, 'ok');
    assert.equal(result.calculation.outputs.length, 2);
    for (const [symbol, value] of Object.entries(expected))
      within(out(result, symbol).value, value, 1e-12);
    for (const o of result.calculation.outputs) {
      assert.match(o.formula, /^[VIRP] = /);
      assert.match(o.substitution, /^[VIRP] = /);
    }
  }
  const r = solveOhm({ v: '120', i: '10', r: '', p: '' });
  assert.equal(out(r, 'R').formula, 'R = V ÷ I');
  assert.equal(out(r, 'R').substitution, 'R = 120 ÷ 10');
  assert.equal(out(r, 'P').formula, 'P = V × I');
  assert.equal(out(r, 'R').rounding, 'R = 12 Ω');
  assert.deepEqual(
    r.calculation.inputs.map((i) => [i.label, i.entered, i.value, i.unit]),
    [
      ['Voltage', '120', 120, 'V'],
      ['Current', '10', 10, 'A'],
    ],
  );
});

test("Ohm's law: validation messages and rounding step", () => {
  assert.equal(solveOhm({ v: '', i: '', r: '', p: '' }).status, 'incomplete');
  assert.equal(solveOhm({ v: '5', i: '', r: '', p: '' }).status, 'incomplete');
  const three = solveOhm({ v: '1', i: '2', r: '3', p: '' });
  assert.equal(three.status, 'invalid');
  assert.match(three.message, /exactly two/);
  const bad = solveOhm({ v: '0', i: '2', r: '', p: '' });
  assert.equal(bad.status, 'invalid');
  assert.match(bad.fieldErrors.v, /greater than zero/);
  assert.equal(solveOhm({ v: 'x', i: '-2', r: '', p: '' }).fieldErrors.i.length > 0, true);
  const third = solveOhm({ v: '100', i: '3', r: '', p: '' });
  assert.equal(out(third, 'R').rounding, 'R = 33.3333 Ω → 33.3 Ω (3 significant figures)');
  assert.deepEqual(workingLines(third.calculation.outputs).length, 6);
  const root = solveOhm({ v: '', i: '', r: '4', p: '100' });
  within(out(root, 'V').value, 20, 1e-12);
  within(out(root, 'I').value, 5, 1e-12);
  assert.equal(out(root, 'V').formula, 'V = √(P × R)');
});

test('AWG size parsing covers 4/0 to 40 and kcmil 250 to 1000', () => {
  assert.deepEqual(parseConductorSize('12'), { kind: 'awg', n: 12 });
  assert.deepEqual(parseConductorSize('#12 AWG'), { kind: 'awg', n: 12 });
  assert.deepEqual(parseConductorSize('4/0'), { kind: 'awg', n: -3 });
  assert.deepEqual(parseConductorSize('0000'), { kind: 'awg', n: -3 });
  assert.deepEqual(parseConductorSize('000'), { kind: 'awg', n: -2 });
  assert.deepEqual(parseConductorSize('2/0'), { kind: 'awg', n: -1 });
  assert.deepEqual(parseConductorSize('1/0'), { kind: 'awg', n: 0 });
  assert.deepEqual(parseConductorSize('0'), { kind: 'awg', n: 0 });
  assert.deepEqual(parseConductorSize('40'), { kind: 'awg', n: 40 });
  assert.deepEqual(parseConductorSize('250'), { kind: 'kcmil', kcmil: 250 });
  assert.deepEqual(parseConductorSize('1000 kcmil'), { kind: 'kcmil', kcmil: 1000 });
  for (const bad of ['41', '100', '249', '1001', '5/0', 'abc', '', '-2', '2.5', '00000']) {
    assert.throws(() => parseConductorSize(bad), RangeError, bad);
  }
  assert.equal(awgLabel(-3), '4/0');
  assert.equal(awgLabel(0), '1/0');
  assert.equal(awgLabel(12), '12');
});

test('circular mils from the geometric formula (12 AWG, 2 AWG, 4/0, 40)', () => {
  within(awgCircularMils(12), 6530, 0.005);
  within(awgCircularMils(2), 66360, 0.005);
  within(awgDiameterInches(-3), 0.46, 1e-12);
  within(awgDiameterInches(36), 0.005, 1e-12);
  within(awgCircularMils(-3), 211600, 1e-9);
  within(awgCircularMils(40), 9.8881, 0.001);
  const r = solveAwg('12');
  assert.equal(r.status, 'ok');
  assert.equal(out(r, 'CM').shown, '6530');
  assert.equal(out(r, 'CM').primary, true);
  assert.equal(out(r, 'd').formula, 'd = 0.005 in × 92^((36 − n) ÷ 39)');
  assert.equal(out(r, 'CM').formula, 'CM = (1000 × d)²');
  assert.match(out(r, 'd').substitution, /n = 12 \(12\)/);
  within(out(r, 'kcmil').value, 6.52995, 1e-4);
  within(out(r, 'A').value, awgCircularMils(12) * MM2_PER_CMIL, 1e-12);
  within(out(r, 'A').value, 3.309, 0.001);
  assert.match(r.calculation.basis, /ASTM B258/);
  const big = solveAwg('250');
  assert.equal(out(big, 'CM').value, 250000);
  assert.equal(out(big, 'CM').formula, 'CM = kcmil × 1000');
  within(out(big, 'd').value, 0.5, 1e-12);
  assert.match(out(solveAwg('4/0'), 'd').substitution, /\(−3\)/);
  assert.equal(solveAwg('').status, 'incomplete');
  assert.equal(solveAwg('99').status, 'invalid');
  assert.ok(solveAwg('99').fieldErrors.size);
});

test('voltage drop: 100 A, 200 ft, #2 Cu, 240 V single-phase', () => {
  const r = vd();
  near(out(r, 'VD').value, 7.78, 0.01);
  near(out(r, 'VD').value, (2 * 12.9 * 100 * 200) / awgCircularMils(2), 1e-9);
  assert.equal(out(r, 'VD').shown, '7.77');
  near(out(r, '%VD').value, 3.24, 0.01);
  assert.equal(out(r, '%VD').shown, '3.24');
  near(out(r, 'V(load)').value, 240 - out(r, 'VD').value, 1e-9);
  assert.equal(out(r, 'VD').formula, 'VD = 2 × K × I × L ÷ CM');
  assert.match(out(r, 'VD').substitution, /^VD = 2 × 12\.9 × 100 × 200 ÷ 66371\.3/);
  assert.equal(out(r, 'VD').exact, '7.774444698');
  assert.equal(r.calculation.verdict, null);
  assert.equal(r.calculation.inputs[0].entered, 'Single-phase, two-wire');
  assert.equal(r.calculation.inputs.find((i) => i.label === 'Load current').value, 100);
});

test('voltage drop: three-phase, aluminium, kcmil, metres and direct circular mils', () => {
  const three = vd({
    system: 'three',
    size: '250',
    material: 'aluminium',
    k: '21.2',
    current: '80',
    length: '300',
    voltage: '480',
  });
  near(out(three, 'VD').value, (Math.sqrt(3) * 21.2 * 80 * 300) / 250000, 1e-9);
  assert.equal(out(three, 'VD').formula, 'VD = √3 × K × I × L ÷ CM');
  assert.ok(three.calculation.inputs.some((i) => i.label === 'K (aluminium)' && i.value === 21.2));
  const metric = vd({ lengthUnit: 'm', length: '60.96' });
  near(out(metric, 'VD').value, out(vd({ length: '200' }), 'VD').value, 1e-9);
  assert.equal(out(metric, 'L').formula, 'L(ft) = L(m) ÷ 0.3048');
  near(out(metric, 'L').value, 200, 1e-9);
  const direct = vd({ sizeMode: 'cm', cm: '66360', size: 'junk' });
  near(out(direct, 'VD').value, (2 * 12.9 * 100 * 200) / 66360, 1e-9);
  near(out(direct, 'VD').value, 7.776, 0.001);
  assert.equal(K_DEFAULTS.copper, 12.9);
  assert.equal(K_DEFAULTS.aluminium, 21.2);
});

test('voltage drop: limit verdict, boundaries and errors', () => {
  assert.equal(vd({ limit: '3' }).calculation.verdict, 'over');
  assert.equal(vd({ limit: '5' }).calculation.verdict, 'within');
  assert.equal(vd({ limit: '3.2393519572925' }).calculation.verdict, 'over');
  assert.equal(vd({ limit: '3.24' }).calculation.verdict, 'within');
  assert.equal(vd({ limit: '3' }).calculation.inputs.at(-1).label, 'Your limit');
  assert.equal(vd({ limit: '101' }).status, 'invalid');
  assert.equal(vd({ limit: '0' }).status, 'invalid');
  assert.equal(vd({ current: '' }).status, 'incomplete');
  assert.match(vd({ current: '', length: '' }).message, /length, current/);
  assert.equal(vd({ size: '' }).status, 'incomplete');
  assert.match(vd({ size: '' }).message, /conductor size/);
  assert.match(vd({ sizeMode: 'cm', cm: '' }).message, /circular mils/);
  assert.ok(vd({ size: '77' }).fieldErrors.size);
  assert.ok(vd({ k: '-1' }).fieldErrors.k);
  assert.ok(vd({ voltage: 'x' }).fieldErrors.voltage);
  assert.ok(vd({ sizeMode: 'cm', cm: '0' }).fieldErrors.cm);
  const huge = vd({ size: '14', current: '1000', length: '5000', voltage: '120' });
  assert.equal(huge.status, 'invalid');
  assert.match(huge.message, /as large as the source voltage/);
});

test('suggested titles and working lines', () => {
  assert.equal(suggestTitle(vd().calculation), 'Voltage drop · 100 A · 2');
  assert.equal(suggestTitle(solveAwg('12').calculation), 'Circular mils · 12 AWG');
  assert.equal(
    suggestTitle(solveOhm({ v: '120', i: '10', r: '', p: '' }).calculation),
    "Ohm's law · R = 12 Ω",
  );
  assert.equal(workingLines(vd().calculation.outputs).length % 3, 0);
});

const NOW = '2026-12-05T10:00:00.000Z';
const sheet = (over = {}) =>
  makeSheet({ id: 's1', name: 'Kitchen feeder', note: 'Panel B', createdAt: NOW, ...over });
const saved = (id, sheetId, at, calc = vd().calculation, title = 'Feeder drop') =>
  makeSaved({ id, sheetId, title, savedAt: at, calculation: calc });

test('sheet and saved-calculation validation', () => {
  assert.equal(sheet({ name: '  Barn  ' }).name, 'Barn');
  assert.throws(() => sheet({ name: '   ' }), /name/);
  assert.throws(() => sheet({ name: 'x'.repeat(61) }), /sheet name/);
  assert.throws(() => sheet({ note: 'x'.repeat(501) }), /note/);
  assert.throws(() => sheet({ id: 'bad id!' }), RangeError);
  assert.throws(() => sheet({ createdAt: 'yesterday' }), RangeError);
  assert.throws(() => saved('c1', 's1', NOW, vd().calculation, '  '), /title/);
  assert.throws(
    () =>
      makeSaved({
        id: 'c1',
        sheetId: 's1',
        title: 't',
        savedAt: NOW,
        calculation: { kind: 'ohm' },
      }),
    RangeError,
  );
  const calc = vd().calculation;
  assert.throws(() => saved('c1', 's1', NOW, { ...calc, verdict: 'maybe' }), RangeError);
  assert.throws(() => saved('c1', 's1', NOW, { ...calc, outputs: [] }), /at least one/);
  assert.throws(() => saved('c1', 's1', NOW, { ...calc, kind: 'ampacity' }), /not recognised/);
  assert.throws(
    () => saved('c1', 's1', NOW, { ...calc, outputs: [{ ...calc.outputs[0], value: NaN }] }),
    RangeError,
  );
  assert.equal(newId('sheet', 1, () => 0).startsWith('sheet_'), true);
});

test('sheet summaries sort by latest activity', () => {
  const a = sheet({ id: 'a', name: 'A', createdAt: '2026-12-01T00:00:00.000Z' });
  const b = sheet({ id: 'b', name: 'B', createdAt: '2026-12-02T00:00:00.000Z' });
  const c = sheet({ id: 'c', name: 'C', createdAt: '2026-11-01T00:00:00.000Z' });
  const calcs = [
    saved('1', 'a', '2026-12-04T00:00:00.000Z'),
    saved('2', 'a', '2026-12-03T00:00:00.000Z'),
  ];
  const summary = summarizeSheets([c, b, a], calcs);
  assert.deepEqual(
    summary.map((s) => [s.sheet.id, s.count]),
    [
      ['a', 2],
      ['b', 0],
      ['c', 0],
    ],
  );
  assert.equal(summary[0].lastAt, '2026-12-04T00:00:00.000Z');
});

test('text export shows inputs, working and verdict', () => {
  const s = sheet();
  const text = sheetToText(
    s,
    [saved('c1', 's1', NOW, vd({ limit: '3' }).calculation), saved('c2', 'other', NOW)],
    new Date(NOW),
  );
  assert.match(text, /^AmpBench job sheet: Kitchen feeder\nNote: Panel B\nExported: 2026-12-05/);
  assert.match(text, /1\. Feeder drop \(Voltage drop, saved 2026-12-05\)/);
  assert.match(text, /VD = 2 × K × I × L ÷ CM/);
  assert.match(text, /OVER YOUR LIMIT/);
  assert.ok(!text.includes('2. '));
  assert.match(sheetToText(s, [], new Date(NOW)), /No calculations saved yet\./);
});

test('CSV escapes quotes and neutralises spreadsheet formulas', () => {
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  for (const lead of ['=', '+', '-', '@', '\t', '\r']) {
    assert.ok(csvCell(`${lead}SUM(A1)`).includes(`'${lead}SUM(A1)`), JSON.stringify(lead));
  }
  const s = sheet({ name: '=HYPERLINK("x")', note: '+1,2' });
  const csv = toCSV([s], [saved('c1', 's1', NOW)]);
  const lines = csv.split('\r\n');
  assert.equal(lines[0], 'Sheet,Sheet note,Saved,Title,Type,Inputs,Results,Working,Verdict');
  assert.ok(
    lines[1].startsWith('"\'=HYPERLINK(""x"")","\'+1,2",2026-12-05,Feeder drop,Voltage drop,'),
  );
  assert.ok(csv.endsWith('\r\n'));
  assert.equal(toCSV([s], []).split('\r\n').length, 2);
  assert.equal(toCSV([], [saved('c1', 's1', NOW)]).split('\r\n').length, 2);
});

test('backup round-trips and rejects anything malformed', () => {
  const s1 = sheet();
  const s2 = sheet({ id: 's2', name: 'Barn' });
  const calcs = [
    saved('c1', 's1', NOW),
    saved('c2', 's2', NOW, solveAwg('4/0').calculation, 'Wire'),
  ];
  const file = JSON.stringify(makeBackup([s1, s2], calcs, new Date(NOW)));
  const back = parseBackup(file);
  assert.deepEqual(back.sheets, [s1, s2]);
  assert.deepEqual(back.calculations, calcs);
  assert.equal(back.exportedAt, NOW);
  const mutate = (fn) => {
    const o = JSON.parse(file);
    fn(o);
    return JSON.stringify(o);
  };
  const bad = {
    'not JSON': 'not json',
    'wrong format': mutate((o) => {
      o.format = 'other';
    }),
    'newer version': mutate((o) => {
      o.version = 2;
    }),
    'old version': mutate((o) => {
      o.version = 0;
    }),
    'missing lists': mutate((o) => {
      delete o.calculations;
    }),
    'duplicate sheet': mutate((o) => {
      o.sheets[1].id = 's1';
    }),
    'duplicate calculation': mutate((o) => {
      o.calculations[1].id = 'c1';
    }),
    'orphan calculation': mutate((o) => {
      o.calculations[0].sheetId = 'ghost';
    }),
    'bad sheet name': mutate((o) => {
      o.sheets[0].name = '';
    }),
    'bad calculation kind': mutate((o) => {
      o.calculations[0].calculation.kind = 'ampacity';
    }),
    'NaN-like value': mutate((o) => {
      o.calculations[0].calculation.outputs[0].value = 'x';
    }),
    'bad date': mutate((o) => {
      o.calculations[0].savedAt = 'later';
    }),
    'array root': '[]',
  };
  for (const [name, text] of Object.entries(bad))
    assert.throws(() => parseBackup(text), RangeError, name);
  const empty = parseBackup(JSON.stringify(makeBackup([], [], new Date(NOW))));
  assert.deepEqual([empty.sheets.length, empty.calculations.length], [0, 0]);
  const tooMany = mutate((o) => {
    o.calculations = Array.from({ length: 5001 }, () => o.calculations[0]);
  });
  assert.throws(() => parseBackup(tooMany), /too large/);
});

test('job sheet search and sorting match name, note, saved calculation title or type', () => {
  const z = sheet({
    id: 'z',
    name: 'Zebra kitchen',
    note: 'Panel B',
    createdAt: '2026-12-01T00:00:00.000Z',
  });
  const a = sheet({ id: 'a', name: 'alpha barn', note: '', createdAt: '2026-12-02T00:00:00.000Z' });
  const m = sheet({
    id: 'm',
    name: 'Middle shop',
    note: 'Panel A',
    createdAt: '2026-11-01T00:00:00.000Z',
  });
  const calcs = [
    saved('cz', 'z', '2026-12-04T00:00:00.000Z', vd().calculation, 'Feeder drop'),
    saved(
      'cm',
      'm',
      '2026-12-03T00:00:00.000Z',
      solveOhm({ v: '120', i: '10', r: '', p: '' }).calculation,
      'Ohm check',
    ),
  ];
  const summaries = summarizeSheets([a, m, z], calcs);
  assert.deepEqual(
    summaries.map((s) => s.sheet.id),
    ['z', 'm', 'a'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, '').map((s) => s.sheet.id),
    ['z', 'm', 'a'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, '', 'name').map((s) => s.sheet.id),
    ['a', 'm', 'z'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, '  KITCHEN ').map((s) => s.sheet.id),
    ['z'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, 'panel b').map((s) => s.sheet.id),
    ['z'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, 'feeder').map((s) => s.sheet.id),
    ['z'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, 'voltage drop').map((s) => s.sheet.id),
    ['z'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, 'middle').map((s) => s.sheet.id),
    ['m'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, 'ohm').map((s) => s.sheet.id),
    ['m'],
  );
  assert.deepEqual(
    filterSheets(summaries, calcs, 'panel', 'name').map((s) => s.sheet.id),
    ['m', 'z'],
  );
  assert.deepEqual(filterSheets(summaries, calcs, 'zzz'), []);
});
