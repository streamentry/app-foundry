import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { categories, entry, ledger } from './fixtures.mjs';

const open = { fiscalStartMonth: 1, events: [] };
const closedQ3 = { fiscalStartMonth: 1, events: [{ id: 'q1', quarterStart: '2026-07-01', kind: 'closed', on: '2026-10-02', reason: '' }] };

test('an entry is validated and normalised', () => {
  const e = d.makeEntry(entry({ description: '  Tutoring  ', method: ' Cash ' }));
  assert.equal(e.description, 'Tutoring');
  assert.equal(e.method, 'Cash');
  for (const bad of [
    { amountMinor: 0 }, { amountMinor: -5 }, { amountMinor: 1.5 }, { amountMinor: d.MAX_MONEY_MINOR + 1 }, { taxBps: 10001 }, { taxBps: -1 },
    { date: '2026-02-30' }, { date: '26-01-01' }, { kind: 'transfer' }, { taxMode: 'maybe' }, { description: '' }, { description: 'two\nlines' },
    { description: 'x'.repeat(81) }, { id: 'bad id!' }, { number: 0 }, { status: 'gone' }, { note: 'x'.repeat(301) },
  ]) assert.throws(() => d.makeEntry(entry(bad)), RangeError, JSON.stringify(bad));
});

test('void entries need a reason and active entries cannot carry one', () => {
  assert.throws(() => d.makeEntry(entry({ status: 'void' })), /reason/);
  assert.throws(() => d.makeEntry(entry({ voided: { on: '2026-10-10', reason: 'x' } })), /reason/);
  assert.throws(() => d.makeEntry(entry({ status: 'void', voided: { on: '2026-10-10', reason: '  ' } })), RangeError);
  assert.doesNotThrow(() => d.makeEntry(entry({ status: 'void', voided: { on: '2026-10-10', reason: 'Duplicate' } })));
});

test('a new entry must fall in an open quarter', () => {
  assert.equal(d.createEntry(entry({ date: '2026-10-05' }), closedQ3).status, 'active');
  assert.throws(() => d.createEntry(entry({ date: '2026-08-05' }), closedQ3), /closed quarter/);
  assert.equal(d.createEntry(entry({ date: '2026-08-05' }), open).date, '2026-08-05');
});

test('ACTIVE to VOID once, with a reason, and never again', () => {
  const voided = d.voidEntry(entry(), { on: '2026-10-10', reason: 'Entered twice' }, open);
  assert.equal(voided.status, 'void');
  assert.deepEqual(voided.voided, { on: '2026-10-10', reason: 'Entered twice' });
  assert.throws(() => d.voidEntry(voided, { on: '2026-10-11', reason: 'again' }, open), /void entry cannot be changed/);
  assert.throws(() => d.voidEntry(entry(), { on: '2026-10-10', reason: '' }, open), /Reason is required/);
});

test('a line in a closed quarter cannot be voided or edited in place', () => {
  const old = entry({ date: '2026-08-01' });
  assert.throws(() => d.voidEntry(old, { on: '2026-10-10', reason: 'x' }, closedQ3), /closed quarter/);
  assert.throws(() => d.editEntry(old, { ...old, description: 'changed' }, closedQ3), /closed quarter/);
});

test('an edit keeps the identity, number and links of the stored entry', () => {
  const stored = entry({ id: 'e9', number: 9, adjustsId: 'e1' });
  const edited = d.editEntry(stored, entry({ id: 'other', number: 77, adjustsId: null, description: 'Corrected', amountMinor: 5000 }), open);
  assert.equal(edited.id, 'e9');
  assert.equal(edited.number, 9);
  assert.equal(edited.adjustsId, 'e1');
  assert.equal(edited.description, 'Corrected');
  assert.equal(edited.amountMinor, 5000);
  assert.equal(edited.status, 'active');
});

test('an edit cannot move a line into a closed quarter', () => {
  assert.throws(() => d.editEntry(entry({ date: '2026-10-05' }), entry({ date: '2026-08-05' }), closedQ3), /closed quarter/);
});

test('an adjustment reverses the original and points at it', () => {
  const original = entry({ id: 'e1', number: 7, date: '2026-08-01', description: 'Tutoring' });
  const adj = d.adjustmentDraft(original, { id: 'e20', number: 20, date: '2026-12-05' });
  assert.equal(adj.kind, 'expense');
  assert.equal(adj.adjustsId, 'e1');
  assert.equal(adj.date, '2026-12-05');
  assert.equal(adj.description, 'Adjusts E-0007: Tutoring');
  assert.equal(adj.amountMinor, original.amountMinor);
  assert.equal(adj.taxBps, original.taxBps);
  assert.equal(adj.status, 'active');
  const saved = d.createEntry(adj, closedQ3);
  assert.equal(saved.adjustsId, 'e1');
  assert.equal(d.adjustmentDraft(entry({ kind: 'expense' }), { id: 'x1', number: 2, date: TODAY_ }).kind, 'income');
  assert.ok(d.adjustmentDraft(entry({ description: 'x'.repeat(80) }), { id: 'x2', number: 2, date: TODAY_ }).description.length <= 80);
});
const TODAY_ = '2026-12-05';

test('references read like E-0001', () => {
  assert.equal(d.formatEntryRef(1), 'E-0001');
  assert.equal(d.formatEntryRef(12345), 'E-12345');
});

test('quarter totals match a hand total to the cent', () => {
  const t = d.quarterTotals(ledger(), '2026-10-01');
  // income: 12000 incl 20% -> net 10000 tax 2000; 1000 incl 8.25% -> net 924 tax 76
  // expense: 6000 excl 20% -> net 6000 tax 1200; 3300 no tax. Void 5000 and the September line are left out.
  assert.deepEqual(t, {
    incomeNetMinor: 10924, expenseNetMinor: 9300, taxCollectedMinor: 2076, taxPaidMinor: 1200, taxPositionMinor: 876,
    profitBeforeTaxMinor: 1624, activeCount: 4, voidCount: 1,
  });
  assert.equal(d.quarterTotals([], '2026-10-01').activeCount, 0);
  assert.equal(d.quarterTotals(ledger(), '2026-07-01').expenseNetMinor, 100);
});

test('quarter bounds include the first and last day', () => {
  const edge = [entry({ id: 'a', number: 1, date: '2026-10-01', amountMinor: 100, taxBps: 0 }), entry({ id: 'b', number: 2, date: '2026-12-31', amountMinor: 200, taxBps: 0 }), entry({ id: 'c', number: 3, date: '2027-01-01', amountMinor: 400, taxBps: 0 })];
  assert.equal(d.quarterTotals(edge, '2026-10-01').incomeNetMinor, 300);
});

test('the tape runs oldest to newest with a running balance and tear lines', () => {
  const tape = d.buildTape(ledger(), 1, '2026-10-01', []);
  assert.deepEqual(tape.map((i) => i.key), ['eF', 'tear-2026-07-01', 'eA', 'eB', 'eC', 'eD', 'eE']);
  const balances = tape.filter((i) => i.type === 'entry').map((i) => i.balanceMinor);
  // -100, +12000, -7200, +1000, -3300, void line leaves the balance alone
  assert.deepEqual(balances, [-100, 11900, 4700, 5700, 2400, 2400]);
  const tear = tape[1];
  assert.equal(tear.type, 'tear');
  assert.equal(tear.totals.expenseNetMinor, 100);
  assert.equal(tear.closed, false);
});

test('a tear line shows a closed quarter as closed, and the current quarter has none', () => {
  const tape = d.buildTape(ledger(), 1, '2026-10-01', fullDataEvents());
  assert.equal(tape.find((i) => i.type === 'tear').closed, true);
  assert.equal(tape.filter((i) => i.type === 'tear').length, 1);
  assert.equal(d.buildTape([], 1, '2026-10-01', []).length, 0);
});
function fullDataEvents() { return closedQ3.events; }

test('entries on the same day keep their number order', () => {
  const same = [entry({ id: 'b', number: 2, date: '2026-10-05' }), entry({ id: 'a', number: 1, date: '2026-10-05' })];
  assert.deepEqual(d.sortForTape(same).map((e) => e.id), ['a', 'b']);
});

test('quarters with entries are listed newest first with the current one', () => {
  assert.deepEqual(d.quarterStartsWithEntries(ledger(), 1, '2026-10-01'), ['2026-10-01', '2026-07-01']);
  assert.deepEqual(d.quarterStartsWithEntries([], 1, '2026-10-01'), ['2026-10-01']);
});

test('forms: an entry form needs an amount, a date and a known category', () => {
  const base = { id: 'e1', number: 1, adjustsId: null };
  const form = { amountText: '120', date: '2026-10-05', kind: 'income', description: 'Tutoring', categoryId: 'cat-sales', taxBps: 2000, taxMode: 'includes', method: '', note: '' };
  const e = d.parseEntryForm(form, base, categories);
  assert.equal(e.amountMinor, 12000);
  assert.equal(e.status, 'active');
  assert.throws(() => d.parseEntryForm({ ...form, amountText: '' }, base, categories), /Enter an amount/);
  assert.throws(() => d.parseEntryForm({ ...form, amountText: '0' }, base, categories), /more than zero/);
  assert.throws(() => d.parseEntryForm({ ...form, date: null }, base, categories), /Choose a date/);
  assert.throws(() => d.parseEntryForm({ ...form, categoryId: 'cat-nope' }, base, categories), /Choose a category/);
  assert.throws(() => d.parseEntryForm({ ...form, categoryId: null }, base, categories), /Choose a category/);
  assert.throws(() => d.parseEntryForm({ ...form, description: ' ' }, base, categories), /Description is required/);
});

test('forms: rates and categories are unique ignoring case and limited', () => {
  const existing = [{ id: 'r1', name: 'Standard', bps: 2000 }];
  assert.equal(d.parseRateForm({ name: 'Zero', percent: '0' }, 'r2', '.', existing).bps, 0);
  assert.equal(d.parseRateForm({ name: 'Reduced', percent: '7,5' }, 'r2', ',', existing).bps, 750);
  assert.throws(() => d.parseRateForm({ name: ' standard ', percent: '5' }, 'r2', '.', existing), /already have/);
  assert.doesNotThrow(() => d.parseRateForm({ name: 'Standard', percent: '21' }, 'r1', '.', existing));
  assert.throws(() => d.parseRateForm({ name: 'Big', percent: '150' }, 'r3', '.', existing), RangeError);
  const many = Array.from({ length: d.MAX_RATES }, (_, i) => ({ id: `r${i}`, name: `Rate ${i}`, bps: i }));
  assert.throws(() => d.parseRateForm({ name: 'One more', percent: '1' }, 'rx', '.', many), /up to/);
  assert.throws(() => d.parseCategoryForm('SALES', 'c2', categories), /already have/);
  assert.equal(d.parseCategoryForm(' Packaging ', 'c3', categories).name, 'Packaging');
});

test('forms: settings need a three letter currency and a valid start month', () => {
  const s = { businessName: 'Maple', currency: 'usd', fiscalStartMonth: 4, setupDone: false };
  assert.deepEqual(d.parseSettingsForm(s, true), { businessName: 'Maple', currency: 'USD', fiscalStartMonth: 4, setupDone: true });
  assert.throws(() => d.parseSettingsForm({ ...s, currency: 'US' }, true), /three letters/);
  assert.throws(() => d.parseSettingsForm({ ...s, currency: 'U$D' }, true), /three letters/);
  assert.throws(() => d.parseSettingsForm({ ...s, fiscalStartMonth: 13 }, true), RangeError);
});
