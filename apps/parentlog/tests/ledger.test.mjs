import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { build, expenseInput, noteInput } from './helpers.mjs';

test('expense status groups are empty for an empty log', () => {
  assert.deepEqual(d.expenseStatusGroups([]), []);
});

test('expense status groups ignore withdrawn expenses and non-expense entries', () => {
  const withdrawn = d.withdrawEntry(build(expenseInput({ amountMinor: 7777 })), 'Entered twice', new Date());
  assert.deepEqual(d.expenseStatusGroups([withdrawn, build(noteInput())]), []);
});

test('settled and waived expenses both count as closed', () => {
  const req = (amountMinor) => d.transitionReimbursement(build(expenseInput({ amountMinor })), 'REQUESTED', new Date());
  const settled = d.transitionReimbursement(req(9999), 'SETTLED', new Date());
  const waived = d.transitionReimbursement(d.transitionReimbursement(req(500), 'DISPUTED', new Date()), 'WAIVED', new Date());
  assert.equal(d.expenseGroup(settled), 'CLOSED');
  assert.equal(d.expenseGroup(waived), 'CLOSED');
  assert.deepEqual(d.expenseStatusGroups([settled, waived]), [{ group: 'CLOSED', count: 2, amountMinor: 10499 }]);
});

test('expense status groups keep display order, omit empty groups and sum hand totals', () => {
  const req = (amountMinor) => d.transitionReimbursement(build(expenseInput({ amountMinor })), 'REQUESTED', new Date());
  const owed = build(expenseInput({ amountMinor: 1234 }));
  const requested = req(3000);
  const disputed = d.transitionReimbursement(req(2000), 'DISPUTED', new Date());
  const closed = d.transitionReimbursement(req(9999), 'SETTLED', new Date());
  const withdrawn = d.withdrawEntry(build(expenseInput({ amountMinor: 7777 })), 'Entered twice', new Date());
  const entries = [closed, withdrawn, disputed, requested, owed];
  const groups = d.expenseStatusGroups(entries);
  assert.deepEqual(groups, [
    { group: 'OWED', count: 1, amountMinor: 1234 },
    { group: 'REQUESTED', count: 1, amountMinor: 3000 },
    { group: 'DISPUTED', count: 1, amountMinor: 2000 },
    { group: 'CLOSED', count: 1, amountMinor: 9999 },
  ]);
  assert.deepEqual(d.expenseStatusGroups([owed, build(noteInput())]), [{ group: 'OWED', count: 1, amountMinor: 1234 }]);
  assert.equal(entries.length, 5); // input order is not changed
});

test('other parent share is round-half-up once per expense and your share is the remainder', () => {
  assert.equal(d.otherShareMinor(12345, 5000), 6173); // 6172.5 rounds up
  assert.equal(d.myShareMinor(12345, 5000), 6172);
  assert.equal(d.otherShareMinor(999, 3333), 333); // 332.9667
  assert.equal(d.otherShareMinor(1, 5000), 1); // 0.5 rounds up
  assert.equal(d.myShareMinor(1, 5000), 0);
  assert.equal(d.otherShareMinor(100, 0), 0);
  assert.equal(d.otherShareMinor(100, 10000), 100);
  assert.equal(d.otherShareMinor(3001, 4000), 1200); // 1200.4
  assert.equal(d.otherShareMinor(10_000_000_000, 6250), 6_250_000_000);
});

test('the two shares always add up to the amount', () => {
  for (const [amount, bps] of [[1, 1], [7, 3333], [99999, 6667], [123457, 5050], [5, 9999]]) {
    assert.equal(d.otherShareMinor(amount, bps) + d.myShareMinor(amount, bps), amount);
  }
});

test('balance counts only open expenses and matches a hand total to the cent', () => {
  const a = build(expenseInput({ amountMinor: 10000, paidBy: 'me', otherShareBps: 5000 }));
  const b = build(expenseInput({ amountMinor: 3001, paidBy: 'other', otherShareBps: 4000 }));
  const settled = d.transitionReimbursement(d.transitionReimbursement(build(expenseInput({ amountMinor: 9999 })), 'REQUESTED', new Date()), 'SETTLED', new Date());
  const withdrawn = d.withdrawEntry(build(expenseInput({ amountMinor: 7777 })), 'Entered twice', new Date());
  const disputed = d.transitionReimbursement(d.transitionReimbursement(build(expenseInput({ amountMinor: 2000, otherShareBps: 2500 })), 'REQUESTED', new Date()), 'DISPUTED', new Date());
  const note = build({ kind: 'note', occurredAt: new Date('2026-12-02T09:00:00Z'), text: 'x', children: [] });
  const bal = d.computeBalance([a, b, settled, withdrawn, disputed, note]);
  assert.equal(bal.owedToMeMinor, 5500); // 5000 + 500
  assert.equal(bal.iOweMinor, 1801); // 3001 - 1200
  assert.equal(bal.netMinor, 3699);
  assert.equal(bal.disputedMinor, 500);
  assert.equal(bal.openCount, 3);
});

test('an empty log has a zero balance and an even direction', () => {
  const bal = d.computeBalance([]);
  assert.deepEqual(bal, { netMinor: 0, owedToMeMinor: 0, iOweMinor: 0, disputedMinor: 0, openCount: 0 });
  assert.equal(d.balanceDirection(0), 'even');
  assert.equal(d.balanceDirection(5), 'owedToMe');
  assert.equal(d.balanceDirection(-5), 'iOwe');
});

test('balance effect is zero once settled or waived', () => {
  const e = build(expenseInput());
  assert.equal(d.balanceEffect(e), 5000);
  const waived = d.transitionReimbursement(d.transitionReimbursement(d.transitionReimbursement(e, 'REQUESTED', new Date()), 'DISPUTED', new Date()), 'WAIVED', new Date());
  assert.equal(d.balanceEffect(waived), 0);
});

test('money parsing is strict and integer', () => {
  assert.equal(d.parseMoney('125'), 12500);
  assert.equal(d.parseMoney('1,250.5'), 125050);
  assert.equal(d.parseMoney('0.07'), 7);
  assert.equal(d.parseMoney(''), null);
  assert.equal(d.parseMoney('125,50', ','), 12550);
  assert.throws(() => d.parseMoney('-5'), RangeError);
  assert.throws(() => d.parseMoney('1.234'), RangeError);
  assert.throws(() => d.parseMoney('12abc'), RangeError);
  assert.throws(() => d.parseMoney('999999999999'), RangeError);
});

test('percent parsing gives basis points and formats back', () => {
  assert.equal(d.parsePercent('50'), 5000);
  assert.equal(d.parsePercent('62.5'), 6250);
  assert.equal(d.parsePercent('33.33'), 3333);
  assert.equal(d.parsePercent('100'), 10000);
  assert.equal(d.parsePercent(''), null);
  assert.equal(d.parsePercent('62,5', ','), 6250);
  assert.throws(() => d.parsePercent('100.01'), RangeError);
  assert.throws(() => d.parsePercent('-1'), RangeError);
  assert.equal(d.formatPercent(6250), '62.5');
  assert.equal(d.formatPercent(5000), '50');
  assert.equal(d.formatPercent(3333), '33.33');
  assert.equal(d.formatMinor(123456), '1,234.56');
  assert.equal(d.plainMinor(5), '0.05');
  assert.equal(d.formatMinorForEdit(125000, ','), '1250,00');
});

test('expense form parsing needs an amount and a share, with no default share', () => {
  const base = { occurredAt: new Date(), category: 'school', description: '', paidBy: 'me', children: [], sep: '.' };
  assert.throws(() => d.parseExpenseForm({ ...base, amountText: '', shareText: '50' }), /amount/i);
  assert.throws(() => d.parseExpenseForm({ ...base, amountText: '10', shareText: '' }), /share/i);
  const ok = d.parseExpenseForm({ ...base, amountText: '12.50', shareText: '40' });
  assert.equal(ok.amountMinor, 1250);
  assert.equal(ok.otherShareBps, 4000);
});
