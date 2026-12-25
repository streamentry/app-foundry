/** What may be stored or restored, what is refused, and what leaves the phone as a file. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BACKUP_FORMAT, MOST_BYTES, readBackup, writeBackup } from '../src/core/backup.ts';
import { LIMITS, readJob, readSaved } from '../src/core/check.ts';
import { piecesCsv } from '../src/core/csv.ts';
import { readPrice, writeMoney } from '../src/core/money.ts';
import { DEFAULT_SETTINGS, readSettings } from '../src/core/settings.ts';
import { inch, seeded } from './bench.mjs';
import { fabric, job, piece } from './shop.mjs';

const NOW = new Date('2026-12-25T10:00:00Z');
const price = { minor: 4850, per: 'yard', currency: 'USD' };
const book = {
  jobs: [
    job({ note: 'Two\nlines', fabric: fabric({ price, repeatV: inch(27) }) }),
    job({ id: 'j2' }),
  ],
  fabrics: [{ id: 'f1', savedAt: 5, fabric: fabric({ price }) }],
};
const file = writeBackup(book, DEFAULT_SETTINGS, NOW);

test('a backup comes back whole', () => {
  const read = readBackup(file);
  assert.equal(read.ok, true);
  assert.deepEqual(
    [read.book, read.settings, read.madeAt],
    [book, DEFAULT_SETTINGS, NOW.toISOString()],
  );
});

test('other files, newer files and huge files are told apart', () => {
  assert.equal(readBackup('photo').why, 'not-json');
  assert.equal(readBackup('[]').why, 'not-ours');
  assert.equal(readBackup('null').why, 'not-ours');
  assert.equal(readBackup('{"app":"skeinlot"}').why, 'not-ours');
  assert.equal(
    readBackup(JSON.stringify({ ...JSON.parse(file), format: BACKUP_FORMAT + 1 })).why,
    'newer',
  );
  assert.equal(readBackup(' '.repeat(MOST_BYTES + 1)).why, 'too-big');
  assert.equal(readBackup(`\uFEFF${file}`).ok, true, 'a byte order mark does no harm');
});

/** Replaces one value anywhere in the file. */
function mutants(value, path = []) {
  const here = [undefined, null, -1, 0.5, 1e99, '', 'x'.repeat(5000), {}, [], true, 'NaN'].map(
    (v) => [path, v],
  );
  if (typeof value !== 'object' || value === null) return here;
  return [...here, ...Object.entries(value).flatMap(([k, v]) => mutants(v, [...path, k]))];
}
const swap = (value, [key, ...rest], to) => {
  if (key === undefined) return to;
  const copy = Array.isArray(value) ? [...value] : { ...value };
  copy[key] = swap(copy[key], rest, to);
  return copy;
};

test('every value of a backup swapped for nonsense: refused, or read as something the app could have made', () => {
  const whole = JSON.parse(file);
  let refused = 0;
  const all = mutants(whole);
  for (const [path, to] of all) {
    const read = readBackup(JSON.stringify(swap(whole, path, to)) ?? '');
    if (!read.ok) {
      refused += 1;
      continue;
    }
    // Taken: then it has to survive another round without a change.
    const again = readBackup(writeBackup(read.book, read.settings, NOW));
    assert.deepEqual(again.book, read.book, path.join('.'));
  }
  assert.ok(refused > all.length * 0.8, `${refused} of ${all.length} refused`);
});

test('things a mutation does not reach', () => {
  const j = job();
  const bad = [
    { ...j, id: '' },
    { ...j, name: '   ' },
    { ...j, pieces: [piece(10, 10, { id: 'a' }), piece(10, 10, { id: 'a' })] },
    { ...j, pieces: [piece(10, 10, { w: inch(10) + 1 })] },
    { ...j, pieces: [piece(10, 10, { qty: 0 })] },
    { ...j, pieces: [piece(10, 10, { part: 'leg' })] },
    { ...j, pieces: Array.from({ length: 4 }, () => piece(1, 1, { qty: 50 })) },
    { ...j, welt: { length: inch(10), strip: inch(40), bias: true } },
    { ...j, fabric: fabric({ motifX: inch(60) }) },
    { ...j, fabric: fabric({ halfDrop: true }) },
    { ...j, stage: 'ordered', ordered: null },
    { ...j, stage: 'draft', ordered: inch(36) },
    { ...j, stage: 'cut', ordered: inch(36), finished: false },
    { ...j, stageOn: '2026-02-30' },
    { ...j, waste: 51 },
    { ...j, fabric: fabric({ price: { ...price, currency: 'XXX' } }) },
  ];
  for (const b of bad) assert.equal(readJob(b), null, JSON.stringify(b).slice(0, 200));
  assert.deepEqual(readJob({ ...j, extra: 'x' }), j, 'unknown fields do not come along');
  assert.equal(readSaved({ id: 'f', savedAt: 1, fabric: { ...fabric(), width: 0 } }), null);
});

test('two jobs or fabrics with one id are refused', () => {
  const twice = { ...book, jobs: [book.jobs[0], book.jobs[0]] };
  assert.equal(readBackup(writeBackup(twice, DEFAULT_SETTINGS, NOW)).why, 'damaged');
  const cloth = { ...book, fabrics: [book.fabrics[0], book.fabrics[0]] };
  assert.equal(readBackup(writeBackup(cloth, DEFAULT_SETTINGS, NOW)).why, 'damaged');
});

test('the fullest book that can be kept fits into a backup that can be opened', () => {
  // Quotation marks and control characters take the most room in JSON.
  const text = (n) => '\u0001'.repeat(n - 1) + 'x';
  const pieces = Array.from({ length: LIMITS.pieces }, (_, i) =>
    piece(10, 10, { id: `${i}`.padStart(36, '0'), name: text(LIMITS.name) }),
  );
  const big = job({ name: text(LIMITS.name), note: text(LIMITS.note), pieces });
  assert.ok(readJob(big));
  const one = writeBackup({ jobs: [big], fabrics: [] }, DEFAULT_SETTINGS, NOW).length;
  assert.ok(one * LIMITS.jobs < MOST_BYTES, `${one * LIMITS.jobs} letters`);
});

test('settings: read whole or not at all', () => {
  assert.deepEqual(readSettings(JSON.parse(JSON.stringify(DEFAULT_SETTINGS))), DEFAULT_SETTINGS);
  for (const v of [
    null,
    {},
    { ...DEFAULT_SETTINGS, hour: 23 },
    { ...DEFAULT_SETTINGS, ruler: 'cubit' },
    { ...DEFAULT_SETTINGS, nudges: {} },
  ])
    assert.equal(readSettings(v), null);
});

test('CSV: no cell can run as a formula, and commas, quotes and lines stay in their cell', () => {
  const evil = ['=1+1', '+1', '-1', '@x', '\t=1', '\n=1', '\r\n@x', ' =1', '＝1'];
  for (const name of evil) {
    const csv = piecesCsv(job({ name, pieces: [piece(10, 10, { name })] }));
    const cells = csv.split('\r\n')[1];
    assert.ok(cells.startsWith("'") || cells.startsWith(`"'`), JSON.stringify(cells));
  }
  const csv = piecesCsv(
    job({ name: 'A "big", chair', pieces: [piece(24.5, 26, { name: 'a\nb', qty: 2 })] }),
  );
  assert.match(
    csv,
    /^Job,Piece,Part,Quantity,Width,Height,Unit,Motif centered,Matched set,May turn,Typical size\r\n/,
  );
  assert.match(csv, /"A ""big"", chair","a\nb",Seat,2,24\.5,26,in,no,no,no,no\r\n$/);
});

test('prices as people type them', () => {
  assert.equal(readPrice('48.50', 'USD'), 4850);
  assert.equal(readPrice(' 48,5 ', 'EUR'), 4850);
  assert.equal(readPrice('5200', 'JPY'), 5200);
  for (const t of ['', '1.234', '-1', '1e3', '12.5.1', '1,234.50', '123456789'])
    assert.equal(readPrice(t, 'USD'), null, t);
  assert.equal(readPrice('52.5', 'JPY'), null, 'yen have no cents');
  assert.equal(writeMoney(4850, 'USD', 'en-US'), '$48.50');
  assert.equal(writeMoney(5200, 'JPY', 'en-US'), '¥5,200');
  const r = seeded(8);
  for (let i = 0; i < 300; i += 1) {
    const minor = r.whole(0, 9_999_999);
    assert.equal(readPrice((minor / 100).toFixed(2), 'USD'), minor);
  }
});
