import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePrice, formatUnit } from '../src/domain/money.ts';
import { MAX_BACKUP_BYTES, backupText, makeBackup, parseBackup } from '../src/domain/backup.ts';
import { toCSV } from '../src/domain/csv.ts';
import { EMPTY_BOOK, addItem, saveQuote, removeQuote, removeItem, updateItem, HISTORY_LIMIT, MAX_ITEMS, MAX_QUOTES, MAX_NAME } from '../src/domain/book.ts';

const base = { name: 'Butter', dim: 'weight', basis: 'lb', need: null, serving: null };
const input = { supplier: 'North', priceMinor: 9000, pack: { count: 36, size: 1, unit: 'lb' }, yieldPct: 100 };

test('prices parse without float error, in either decimal style', () => {
  for (const [t, want] of [['12.34', 1234], ['12,34', 1234], ['1,234.56', 123456], ['1.234,56', 123456], ['1,234', 123400], ['7', 700], ['0.5', 50], ['$19.99', 1999], ['.75', 75]]) assert.equal(parsePrice(t, 2), want, t);
  for (const t of ['', '0', '-4', 'abc', '1.2.3', '12.345', '99999999999', '0,500', '1,234,56', '12 34', '1.234', '1,23,456', '12.', '1.234.56']) assert.equal(parsePrice(t, 2), null, t);
  assert.equal(parsePrice('125.000', 0), 125000);
});

test('a price moved to another supplier does not inherit the first one\'s history', () => {
  const start = saveQuote(addItem(EMPTY_BOOK, base, 'i1', 1), 'i1', null, { ...input, priceMinor: 1000 }, 'q1', 1);
  const moved = saveQuote(start, 'i1', 'q1', { ...input, supplier: 'US Foods', priceMinor: 1200 }, 'x', 2);
  assert.deepEqual(moved.items[0].quotes[0].history, []);
  const risen = saveQuote(start, 'i1', 'q1', { ...input, priceMinor: 1200 }, 'x', 2);
  const renamed = saveQuote(risen, 'i1', 'q1', { ...input, supplier: 'Northern', priceMinor: 1200 }, 'x', 3);
  assert.equal(renamed.items[0].quotes[0].history.length, 1, 'a corrected name with the same price keeps its history');
});

test('small unit costs keep enough digits to tell apart', () => {
  assert.equal(formatUnit(4.12, 2), '0.0412');
  assert.equal(formatUnit(190, 2), '1.90');
  assert.equal(formatUnit(237.5, 2), '2.375');
  assert.notEqual(formatUnit(1500 / 22679.6185, 2), formatUnit(1680 / 22679.6185, 2));
});

test('book edits are immutable, keep history and cap it', () => {
  const a = addItem(EMPTY_BOOK, base, 'i1', 1);
  assert.equal(EMPTY_BOOK.items.length, 0);
  let b = saveQuote(a, 'i1', null, input, 'q1', 10);
  assert.equal(b.items[0].quotes[0].history.length, 0);
  b = saveQuote(b, 'i1', 'q1', { ...input, priceMinor: 9500 }, 'x', 20);
  assert.deepEqual(b.items[0].quotes[0].history.map((h) => h.priceMinor), [9000]);
  const same = saveQuote(b, 'i1', 'q1', { ...input, priceMinor: 9500 }, 'x', 30);
  assert.equal(same.items[0].quotes[0].history.length, 1);
  assert.equal(same.items[0].quotes[0].at, 30, 'confirming the same price refreshes its date');
  for (let n = 0; n < 40; n++) b = saveQuote(b, 'i1', 'q1', { ...input, priceMinor: 100 + n }, 'x', 100 + n);
  assert.equal(b.items[0].quotes[0].history.length, HISTORY_LIMIT);
  assert.equal(removeQuote(b, 'i1', 'q1').items[0].quotes.length, 0);
  assert.equal(removeItem(b, 'i1').items.length, 0);
  assert.equal(updateItem(b, 'i1', { ...base, name: 'Butter AA' }).items[0].quotes.length, 1);
});

test('changing how an item is measured is refused while it has prices', () => {
  const b = saveQuote(addItem(EMPTY_BOOK, base, 'i1', 1), 'i1', null, input, 'q1', 10);
  assert.throws(() => updateItem(b, 'i1', { ...base, dim: 'volume', basis: 'gal' }), RangeError);
});

test('backup round trip; damaged files are refused whole', () => {
  const b = saveQuote(addItem(EMPTY_BOOK, base, 'i1', 1), 'i1', null, input, 'q1', 10);
  const text = JSON.stringify(makeBackup(b, new Date(0)));
  assert.deepEqual(parseBackup(text), b);
  const mutate = (f) => { const x = JSON.parse(text); f(x); return JSON.stringify(x); };
  for (const [why, t] of [
    ['junk', 'nope'], ['other app', '{"app":"coldhold"}'],
    ['negative price', mutate((x) => { x.book.items[0].quotes[0].priceMinor = -1; })],
    ['float price', mutate((x) => { x.book.items[0].quotes[0].priceMinor = 1.5; })],
    ['wrong unit kind', mutate((x) => { x.book.items[0].quotes[0].pack.unit = 'gal'; })],
    ['yield 0', mutate((x) => { x.book.items[0].quotes[0].yieldPct = 0; })],
    ['duplicate id', mutate((x) => { x.book.items.push(x.book.items[0]); })],
    ['newer version', mutate((x) => { x.version = 99; })],
  ]) assert.throws(() => parseBackup(t), RangeError, why);
});

test('CSV escapes quotes and spreadsheet formulas', () => {
  const b = saveQuote(addItem(EMPTY_BOOK, { ...base, name: '=HYPERLINK("x")' }, 'i1', 1), 'i1', null, { ...input, supplier: 'A, "B"' }, 'q1', 10);
  const csv = toCSV(b, 'USD', 2);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /"A, ""B"""/);
  assert.equal(csv.trim().split('\r\n').length, 2);
  assert.ok(csv.startsWith('\ufeff'), 'Excel needs the mark to read × correctly');
  const evening = new Date(2026, 11, 23, 23, 30).getTime();
  assert.match(toCSV(saveQuote(addItem(EMPTY_BOOK, base, 'i1', 1), 'i1', null, input, 'q1', evening), 'USD', 2), /"2026-12-23"/);
});

test('one supplier typed in two cases stays one supplier', () => {
  let b = addItem(addItem(EMPTY_BOOK, base, 'i1', 1), { ...base, name: 'Oil' }, 'i2', 1);
  b = saveQuote(b, 'i1', null, { ...input, supplier: 'Sysco' }, 'q1', 1);
  b = saveQuote(b, 'i2', null, { ...input, supplier: ' sysco ' }, 'q2', 1);
  assert.equal(b.items[1].quotes[0].supplier, 'Sysco');
  b = saveQuote(removeItem(b, 'i2'), 'i1', 'q1', { ...input, supplier: 'SYSCO' }, 'x', 2);
  assert.equal(b.items[0].quotes[0].supplier, 'SYSCO', 'the only use can be respelled');
});

test('respelling a supplier while editing applies everywhere; a backup cannot split one', () => {
  let b = addItem(addItem(EMPTY_BOOK, base, 'i1', 1), { ...base, name: 'Oil' }, 'i2', 1);
  b = saveQuote(b, 'i1', null, { ...input, supplier: 'sysco' }, 'q1', 1);
  b = saveQuote(b, 'i2', null, { ...input, supplier: 'sysco' }, 'q2', 1);
  b = saveQuote(b, 'i1', 'q1', { ...input, supplier: 'Sysco' }, 'x', 2);
  assert.deepEqual(b.items.map((i) => i.quotes[0].supplier), ['Sysco', 'Sysco']);
  const x = JSON.parse(JSON.stringify(makeBackup(b, new Date(0))));
  x.book.items[1].quotes[0].supplier = 'SYSCO';
  assert.deepEqual(parseBackup(JSON.stringify(x)).items.map((i) => i.quotes[0].supplier), ['Sysco', 'Sysco']);
});

test('currencies without cents keep close unit prices apart', () => {
  assert.equal(formatUnit(12.4, 0), '12.4');
  assert.equal(formatUnit(11.6, 0), '11.6');
  assert.equal(formatUnit(125000, 0), '125,000');
  assert.equal(formatUnit(1234.5, 2), '12.35');
});

test('the largest book the app can hold still makes a backup it can restore', () => {
  const past = { priceMinor: 9_999_999_999, pack: { count: 10_000, size: 123456.7890123, unit: 'floz' }, yieldPct: 100, at: 1_798_018_592_393 };
  const wide = '\u20ab'.repeat(MAX_NAME);
  const quotes = Array.from({ length: MAX_QUOTES }, (_, n) => ({ ...past, id: `${n}`.padStart(36, '0'), supplier: wide, history: Array.from({ length: HISTORY_LIMIT }, () => past) }));
  const item = { name: wide, dim: 'volume', basis: 'floz', need: 1234567890.123, serving: { size: 1.5, unit: 'floz' }, id: '0'.repeat(36), createdAt: 1_798_018_592_393, quotes };
  assert.ok(Buffer.byteLength(backupText({ items: [item] }, 'USD', new Date(0))) * MAX_ITEMS < MAX_BACKUP_BYTES);
  const text = backupText({ items: [item] }, 'VND', new Date(0));
  assert.equal(parseBackup(text).items[0].quotes.length, MAX_QUOTES);
  assert.equal(JSON.parse(text).currency, 'VND');
});

test('a unit change that makes the amount unreadable is refused', () => {
  const b = addItem(EMPTY_BOOK, { ...base, need: 30_000_000 }, 'i1', 1);
  assert.throws(() => updateItem(b, 'i1', { ...base, basis: 'g', need: 30_000_000 * 453.59237 }), RangeError);
});

test('CSV unit costs keep the digits that separate suppliers', () => {
  const kg = { count: 1, size: 25, unit: 'kg' };
  let b = addItem(EMPTY_BOOK, { ...base, basis: 'g' }, 'i1', 1);
  b = saveQuote(b, 'i1', null, { ...input, supplier: 'A', priceMinor: 1500, pack: kg }, 'q1', 1);
  b = saveQuote(b, 'i1', null, { ...input, supplier: 'B', priceMinor: 1510, pack: kg }, 'q2', 1);
  assert.match(toCSV(b, 'USD', 2), /"0.0006"[\s\S]*"0.000604"/);
  const dong = saveQuote(addItem(EMPTY_BOOK, { ...base, basis: 'g' }, 'i1', 1), 'i1', null, { ...input, priceMinor: 400, pack: { count: 1, size: 1000, unit: 'kg' } }, 'q1', 1);
  assert.match(toCSV(dong, 'VND', 0), /"0.0004"/);
  const large = saveQuote(addItem(EMPTY_BOOK, base, 'i1', 1), 'i1', null, { ...input, priceMinor: 1_234_567_00, pack: { count: 1, size: 1, unit: 'lb' } }, 'q1', 1);
  assert.match(toCSV(large, 'USD', 2), /"1234567.00"/, 'no grouping marks');
});
