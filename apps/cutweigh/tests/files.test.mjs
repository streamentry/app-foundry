/** The sheet, the CSV and the backup. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readBackup, writeBackup } from '../src/domain/backup.ts';
import { checkTests, MOST_TESTS } from '../src/domain/check.ts';
import { csvOf } from '../src/domain/csv.ts';
import { DEFAULT_SETTINGS, firstSettings, readSettings } from '../src/domain/settings.ts';
import { sheetOf } from '../src/domain/sheet.ts';
import { line, must, shoulder, shut, test1 } from './kit.mjs';

const NOW = new Date('2026-12-24T10:00:00Z');
const read = (tests) => readBackup(writeBackup(tests, DEFAULT_SETTINGS, NOW));

test('the sheet lines up and balances', () => {
  const text = sheetOf(shut({ supplier: 'Hollis Farm', note: 'Second side' }), 'weight');
  const rows = text.split('\n');
  const ends = rows.filter((r) => /\d kg( |$)/.test(r)).map((r) => r.indexOf(' kg'));
  assert.equal(new Set(ends).size, 1, `weights end in one column:\n${text}`);
  for (const part of [
    'Lamb shoulder',
    'Hollis Farm',
    '2026-12-24',
    '10.000 kg',
    '£80.00',
    'Roast',
    'Loss',
    '0.500 kg',
    '85.0%',
    '£11.00 per kg',
    'Second side',
  ])
    assert.ok(text.includes(part), `${part} is missing:\n${text}`);
  assert.ok(rows.every((r) => r === r.trimEnd()));
});

test('the sheet says what it cannot say', () => {
  const text = sheetOf(test1({ lines: [line('cut', 'Loin', 1_000)] }), 'value');
  assert.match(text, /still on the block/i);
  assert.match(text, /price/i);
  assert.doesNotMatch(text, /NaN|undefined|null|Infinity/);
  assert.match(sheetOf(shoulder({ weight: 9_000 }), 'weight'), /more weighed out than came in/i);
});

test('one CSV row per line, numbers with a point, and a row for an empty test', () => {
  const rows = csvOf([shut(), test1({ id: 't2', date: '2026-12-25' })])
    .trimEnd()
    .split('\r\n');
  assert.equal(rows.length, 1 + 1 + 4);
  assert.match(rows[0], /^Date,Item,Supplier,Status,Weight in,Unit,Cost,Currency,/);
  assert.match(rows[1], /^2026-12-25,Lamb shoulder,,open,10\.000,kg,80\.00,£,/, 'newest first');
  assert.match(rows[2], /,cut,Roast,5\.000,50\.0,14\.50,11\.00,11\.90,/);
  const width = rows[0].split(',').length;
  assert.ok(rows.every((r) => r.split(',').length === width));
});

test('CSV: no formula, whatever a name looks like, and correct quoting', () => {
  const evil = ['=1+1', '+1', '-1', '@x', '\t=1', '\r=1', '\n=1', ' =1', '＝1'];
  const t = shut({
    lines: evil.map((name) => line('cut', name, 100, 5)),
    supplier: '=HYPERLINK("http://x")',
    note: 'a "b", c\nd',
  });
  const csv = csvOf([t]);
  assert.doesNotMatch(csv, /(^|,|\n|")[=+@＝]/);
  assert.ok(csv.includes('"\'=HYPERLINK(""http://x"")"'));
  assert.ok(csv.includes('"a ""b"", c\nd"'));
  const over = csvOf([shoulder({ weight: 9_000 })]);
  assert.match(over, /,-0\.500,/, 'our own negative numbers stay numbers');
});

test('a backup comes back exactly', () => {
  const tests = [shut(), shoulder({ id: 't2' }), test1({ id: 't3', unit: 'lb' })];
  const back = must(read(tests));
  assert.deepEqual(back.tests, tests);
  assert.deepEqual(back.settings, DEFAULT_SETTINGS);
  assert.equal(back.savedAt, NOW.toISOString());
});

test('a backup that is wrong anywhere is refused, with a reason', () => {
  const file = JSON.parse(writeBackup([shut()], DEFAULT_SETTINGS, NOW));
  const why = (change) => {
    const copy = structuredClone(file);
    change(copy);
    return readBackup(JSON.stringify(copy)).why;
  };
  assert.equal(readBackup('{').why, 'not-json');
  assert.equal(readBackup('[]').why, 'not-ours');
  assert.equal(readBackup('null').why, 'not-ours');
  assert.equal(readBackup(' '.repeat(50_000_000)).why, 'too-big');
  assert.equal(
    why((f) => (f.app = 'skeinlot')),
    'not-ours',
  );
  assert.equal(
    why((f) => (f.version = 2)),
    'newer',
  );
  assert.equal(
    why((f) => (f.version = 0)),
    'shape',
  );
  assert.equal(
    why((f) => (f.version = '1')),
    'shape',
  );
  assert.equal(
    why((f) => (f.savedAt = 'soon')),
    'shape',
  );
  assert.equal(
    why((f) => delete f.tests),
    'shape',
  );
  assert.equal(
    why((f) => (f.settings.unit = 'stone')),
    'settings',
  );
  assert.equal(
    why((f) => f.tests.push(f.tests[0])),
    'twice',
  );
  const breaks = [
    (t) => (t.weight = '10'),
    (t) => (t.weight = 0),
    (t) => (t.weight = 1.5),
    (t) => (t.cost = -1),
    (t) => (t.cost = null),
    (t) => (t.item = ''),
    (t) => (t.item = 'x'.repeat(500)),
    (t) => (t.date = '2026-13-01'),
    (t) => (t.status = 'half'),
    (t) => (t.closedOn = null),
    (t) => (t.unit = 'st'),
    (t) => (t.money = { symbol: '$', decimals: 3 }),
    (t) => (t.lines = {}),
    (t) => (t.lines[0].weight = -5),
    (t) => (t.lines[0].kind = 'bone'),
    (t) => (t.lines[3].price = 5),
    (t) => (t.lines[2].price = null),
    (t) => (t.lines[1].id = t.lines[0].id),
    (t) => (t.lines = []),
    (t) => (t.createdAt = 'now'),
  ];
  for (const b of breaks) assert.equal(why((f) => b(f.tests[0])) !== undefined, true, String(b));
});

test('the size the app allows can be backed up and restored', () => {
  const tests = Array.from({ length: MOST_TESTS }, (_, i) =>
    test1({ id: `t${i}`, lines: Array.from({ length: 12 }, () => line('cut', 'Roast', 500, 900)) }),
  );
  assert.equal(checkTests(tests).ok, true);
  assert.equal(must(read(tests)).tests.length, MOST_TESTS);
  assert.equal(checkTests([...tests, test1({ id: 'more' })]).ok, false);
});

test('settings: read whole or not at all, and a first guess by region', () => {
  assert.deepEqual(readSettings(JSON.parse(JSON.stringify(DEFAULT_SETTINGS))), DEFAULT_SETTINGS);
  for (const bad of [
    { unit: 'st' },
    { target: 951 },
    { target: 5.5 },
    { nudgeHour: 7 },
    { nudgeHour: 21 },
    { staleWeeks: 3 },
    { method: 'x' },
    { nudges: { open: true } },
    { money: { symbol: 'x'.repeat(9), decimals: 2 } },
  ])
    assert.equal(readSettings({ ...DEFAULT_SETTINGS, ...bad }), null, JSON.stringify(bad));
  const guess = (tag) => {
    const { unit, money } = firstSettings(tag);
    return [unit, money.symbol, money.decimals];
  };
  assert.deepEqual(guess('en-US'), ['lb', '$', 2]);
  assert.deepEqual(guess('en-GB'), ['kg', '£', 2]);
  assert.deepEqual(guess('de-DE'), ['kg', '€', 2]);
  assert.deepEqual(guess('ja-JP'), ['kg', '¥', 0]);
  assert.deepEqual(guess('vi-Latn-VN'), ['kg', '₫', 0]);
  assert.deepEqual(guess('xx'), ['kg', '$', 2]);
  assert.deepEqual(guess(undefined), ['kg', '$', 2]);
});
