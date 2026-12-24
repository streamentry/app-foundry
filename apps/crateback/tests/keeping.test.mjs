import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addStop,
  EMPTY_BOOK,
  holdings,
  overdue,
  saveCustomer,
  voidStop,
} from '../src/domain/ledger.ts';
import { BACKUP_MESSAGES, LEDGER_MESSAGES } from '../src/domain/messages.ts';
import { bookFromParts, changedParts, HEAD } from '../src/domain/parts.ts';
import { EMPTY_MEMORY, opened, readMemory, settle, usualHour } from '../src/domain/memory.ts';
import { amountText, CURRENCIES, readAmount, sameFigure, showAmount } from '../src/domain/money.ts';
import { sampleBook, SAMPLE_SETTINGS } from '../src/domain/sample.ts';
import { exportBackup, parseBackup } from '../src/domain/backup.ts';
import { limitStep, partOf, readSettings } from '../src/domain/settings.ts';
import { count, crates, plainDay } from '../src/domain/words.ts';
import { book2, stop, TODAY } from './kit.mjs';

/** The members of a string union, read from its source so that a new one cannot be forgotten here. */
function union(file, name) {
  const source = readFileSync(new URL(`../src/domain/${file}`, import.meta.url), 'utf8');
  const body = source.split(`export type ${name} =`)[1].split(';')[0];
  return [...body.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

test('every ledger refusal and every backup refusal has its own plain message', () => {
  for (const [codes, messages, least] of [
    [union('ledger.ts', 'LedgerCode'), LEDGER_MESSAGES, 14],
    [union('backup.ts', 'BackupFailure'), BACKUP_MESSAGES, 12],
  ]) {
    assert.ok(codes.length >= least, `${codes.length} codes were read`);
    assert.deepEqual(Object.keys(messages).sort(), [...codes].sort());
    for (const code of codes) {
      assert.match(messages[code], /^[A-Z].{8,110}\.$/, code);
      assert.doesNotMatch(messages[code], /_|!|error|invalid/i, code);
    }
    assert.equal(new Set(Object.values(messages)).size, codes.length);
  }
});

const apply = (stored, change) => {
  const map = new Map(stored.map((p) => [p.key, p]));
  for (const key of change.remove) map.delete(key);
  for (const p of change.write) map.set(p.key, p);
  return [...map.values()];
};

test('storage: a stop rewrites only its own month, and the book reads back the same', () => {
  let b = addStop(book2(), stop('s1', 'cafe', '2026-11-20', [['milk', 10, 0]]), TODAY);
  let stored = apply([], changedParts(null, b));
  const next = addStop(
    b,
    stop('s2', 'cafe', '2026-12-02', [
      ['milk', 0, 3],
      ['bread', 2, 0],
    ]),
    TODAY,
  );
  const change = changedParts(b, next);
  assert.deepEqual(
    change.write.map((p) => p.key),
    ['lines:2026-12'],
  );
  stored = apply(stored, change);
  b = voidStop(next, 's1', 99);
  const undo = changedParts(next, b);
  assert.deepEqual(
    undo.write.map((p) => p.key),
    ['lines:2026-11'],
  );
  stored = apply(stored, undo);
  assert.deepEqual(bookFromParts(stored), { ok: true, book: b });
  const named = saveCustomer(b, { ...b.customers[0], name: 'Corner Cafe 2' });
  assert.deepEqual(
    changedParts(b, named).write.map((p) => p.key),
    [HEAD],
  );
  assert.deepEqual(changedParts(b, b), { write: [], remove: [] });
  const emptied = changedParts(b, EMPTY_BOOK);
  assert.deepEqual([...emptied.remove].sort(), ['lines:2026-11', 'lines:2026-12']);
});

test('storage: nothing stored is an empty book; anything unreadable is a failure, never an empty book', () => {
  assert.deepEqual(bookFromParts([]).book, { types: [], customers: [], entries: [] });
  const stored = changedParts(null, sampleBook(TODAY)).write;
  const broken = (key, text) =>
    bookFromParts(stored.map((p) => (p.key === key ? { key, text } : p)));
  assert.equal(broken(HEAD, '{').reason, 'not_json');
  assert.equal(broken(HEAD, 'null').reason, 'bad_shape');
  assert.equal(broken(HEAD, '{"version":2,"types":[],"customers":[]}').reason, 'newer_version');
  assert.equal(broken('lines:2026-12', '{}').reason, 'bad_shape');
  assert.equal(broken('lines:2026-12', '[{}]').reason, 'bad_entry');
  assert.equal(bookFromParts(stored.filter((p) => p.key !== HEAD)).reason, 'bad_shape');
});

const at = (day, hour) => new Date(`${day}T00:00:00`).setHours(hour);

test('a reminder joins the history only after its time, and an opening is one hour per day', () => {
  const pending = { day: '2026-12-20', kind: 'tally', line: 2, fireAt: at('2026-12-20', 10) };
  const m = { ...EMPTY_MEMORY, pending };
  assert.equal(settle(m, at('2026-12-20', 9)), m);
  const after = settle(m, at('2026-12-20', 10));
  assert.deepEqual(after.history, [{ day: '2026-12-20', kind: 'tally', line: 2 }]);
  assert.equal(after.pending, null);
  let o = opened(m, at('2026-12-21', 6));
  assert.equal(o.lastOpenDay, '2026-12-21');
  assert.equal(o.history.length, 1, 'settled before the opening is recorded');
  o = opened(o, at('2026-12-21', 17));
  assert.deepEqual(o.openHours, [6]);
});

test('the usual hour needs three days and follows the newer habit in a tie', () => {
  assert.equal(usualHour([6, 6]), null);
  assert.equal(usualHour([6, 6, 14]), 6);
  assert.equal(usualHour([6, 14, 6, 14]), 14);
});

test('stored reminder memory survives a round trip and drops what it cannot use', () => {
  const m = opened(
    {
      ...EMPTY_MEMORY,
      answer: 'yes',
      pending: { day: '2026-12-30', kind: 'overdue', line: 1, fireAt: 9e12 },
    },
    at(TODAY, 7),
  );
  assert.deepEqual(readMemory(JSON.stringify(m)), m);
  assert.deepEqual(readMemory(null), EMPTY_MEMORY);
  assert.deepEqual(readMemory('{'), EMPTY_MEMORY);
  assert.deepEqual(readMemory('{"history":[{"day":"x"}],"openHours":[99,6]}').openHours, [6]);
});

test('amounts: typed with a point or a comma, whole minor units, never guessed', () => {
  assert.equal(readAmount('4.5', 'EUR'), 450);
  assert.equal(readAmount('4,50', 'EUR'), 450);
  assert.equal(readAmount('', 'EUR'), null);
  assert.equal(readAmount('500', 'JPY'), 500);
  assert.equal(readAmount('1.250', 'KWD'), 1250);
  for (const bad of ['4.505', '-4', '1e3', '4.', 'abc', '1,000.00', '99999999999'])
    assert.equal(readAmount(bad, 'EUR'), undefined, bad);
  assert.equal(readAmount('4.5', 'JPY'), undefined);
  assert.equal(showAmount(120450, 'EUR'), 'EUR 1,204.50');
  assert.equal(showAmount(5, 'USD'), 'USD 0.05');
  assert.equal(showAmount(12000, 'VND'), 'VND 12,000');
  for (const { code } of CURRENCIES)
    assert.equal(readAmount(amountText(12345, code), code), 12345, code);
  assert.equal(new Set(CURRENCIES.map((c) => c.code)).size, CURRENCIES.length);
  for (const { code } of CURRENCIES)
    assert.ok(readSettings({ ...SAMPLE_SETTINGS, currency: code }), code);
});

test('changing currency keeps the figure and never converts it', () => {
  assert.equal(sameFigure(450, 'EUR', 'USD'), 450);
  assert.equal(sameFigure(450, 'EUR', 'KWD'), 4500);
  assert.equal(sameFigure(450, 'EUR', 'JPY'), 5);
});

test('the sample round is a valid book with every state a screenshot needs', () => {
  const b = sampleBook(TODAY);
  assert.equal(parseBackup(exportBackup(b, SAMPLE_SETTINGS, 1)).ok, true);
  assert.ok(overdue(b, TODAY, SAMPLE_SETTINGS.overdueDays).length >= 2);
  assert.ok(
    holdings(b).some((r) => r.total === 0),
    'a customer who is square',
  );
  assert.ok(holdings(b).every((r) => r.total >= 0));
});

test('counts and days in words', () => {
  assert.equal(crates(1), '1 crate');
  assert.equal(crates(1200), '1,200 crates');
  assert.equal(count(-3), '\u22123');
  assert.equal(plainDay('2026-12-04'), '4 Dec 2026');
});

test('the waiting limit steps along the usual choices, from a restored one in between too', () => {
  assert.deepEqual([limitStep(28, 1), limitStep(28, -1)], [42, 21]);
  assert.deepEqual([limitStep(7, -1), limitStep(60, 1)], [null, null]);
  assert.deepEqual([limitStep(30, 1), limitStep(30, -1)], [42, 28]);
  assert.equal(limitStep(365, -1), 60);
});

test('a stored reminder hour falls in the nearest part of the day', () => {
  assert.equal(partOf(null), null);
  assert.deepEqual([partOf(8), partOf(11), partOf(15), partOf(20)], [8, 12, 12, 18]);
});
