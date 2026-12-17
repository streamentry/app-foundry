import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, appealing, makeCtx, matched, questioned, received } from './fixtures.mjs';

const exp = (id, date, amountMinor, paidBy = '', category = 'other') => ({
  id,
  recipientId: null,
  date,
  category,
  amountMinor,
  paidBy,
  note: '',
});

test('month total is the exact sum of that calendar month only', () => {
  const all = [
    exp('a', '2026-12-01', 1999, 'Sam'),
    exp('b', '2026-12-31', 1, 'Sam'),
    exp('c', '2026-11-30', 5000),
    exp('d', '2027-01-01', 700),
  ];
  assert.equal(d.monthTotal(all, '2026-12'), 2000);
  assert.equal(d.monthTotal(all, '2026-11'), 5000);
  assert.equal(d.monthTotal(all, '2027-01'), 700);
  assert.equal(d.monthTotal(all, '2026-10'), 0);
});

test('thirty cents ten times is exactly three dollars (integer cents)', () => {
  const all = Array.from({ length: 10 }, (_, i) => exp(`e${i}`, '2026-12-02', 30));
  assert.equal(d.monthTotal(all, '2026-12'), 300);
});

test('per-payer totals group names ignoring case, sort by amount, and apply no split rules', () => {
  const all = [
    exp('a', '2026-12-01', 2500, 'Sam'),
    exp('b', '2026-12-02', 1000, 'sam '),
    exp('c', '2026-12-03', 4000, 'Priya'),
    exp('d', '2026-12-04', 300, ''),
    exp('e', '2026-11-04', 9999, 'Sam'),
  ];
  const totals = d.payerTotals(all, '2026-12');
  assert.deepEqual(totals, [
    { name: 'Priya', totalMinor: 4000 },
    { name: 'Sam', totalMinor: 3500 },
    { name: '', totalMinor: 300 },
  ]);
  assert.equal(
    totals.reduce((s, t) => s + t.totalMinor, 0),
    d.monthTotal(all, '2026-12'),
  );
});

test('month expenses are newest first; month list always includes the current month', () => {
  const all = [exp('a', '2026-12-01', 1), exp('b', '2026-12-09', 2), exp('c', '2026-10-09', 3)];
  assert.deepEqual(
    d.monthExpenses(all, '2026-12').map((e) => e.id),
    ['b', 'a'],
  );
  assert.deepEqual(d.monthsWithExpenses(all, '2026-12'), ['2026-12', '2026-10']);
  assert.deepEqual(d.monthsWithExpenses([], '2026-12'), ['2026-12']);
});

test('expense validation: positive cents, known category, valid date', () => {
  assert.throws(() => d.makeExpense(exp('a', '2026-12-01', 0)), RangeError);
  assert.throws(
    () => d.makeExpense({ ...exp('a', '2026-12-01', 5), category: 'travel' }),
    RangeError,
  );
  assert.throws(() => d.makeExpense(exp('a', '2026-02-30', 5)), /valid date/);
  assert.deepEqual(d.CATEGORIES, ['transport', 'supplies', 'pharmacy', 'homeHelp', 'other']);
  assert.throws(
    () =>
      d.parseExpenseForm(
        { recipientId: null, date: TODAY, category: 'other', amount: '0', paidBy: '', note: '' },
        '.',
      ),
    /more than zero/,
  );
  assert.equal(
    d.parseExpenseForm(
      {
        recipientId: null,
        date: TODAY,
        category: 'other',
        amount: '12.34',
        paidBy: ' Sam ',
        note: '',
      },
      '.',
    ).amountMinor,
    1234,
  );
});

test('weekly tasks repeat seven days later; none does not repeat', () => {
  const t = d.newTask({ id: 't1', title: 'Refill', dueDate: '2026-12-28', repeat: 'weekly' });
  assert.equal(d.nextDueDate(t), '2027-01-04');
  assert.equal(
    d.nextDueDate(d.newTask({ id: 't2', title: 'x', dueDate: TODAY, repeat: 'none' })),
    null,
  );
});

test('monthly tasks on day 29 to 31 clamp to the last day and return to the anchor', () => {
  let t = d.newTask({ id: 't1', title: 'Rent', dueDate: '2027-01-31', repeat: 'monthly' });
  assert.equal(t.anchorDay, 31);
  const seen = [];
  let n = 0;
  for (let i = 0; i < 4; i += 1) {
    const { next } = d.completeTask(t, TODAY, () => `n${++n}`);
    seen.push(next.dueDate);
    t = next;
  }
  assert.deepEqual(seen, ['2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31']);
  assert.equal(
    d.nextDueDate(d.newTask({ id: 'y', title: 'x', dueDate: '2028-01-29', repeat: 'monthly' })),
    '2028-02-29',
  );
  assert.equal(
    d.nextDueDate(d.newTask({ id: 'z', title: 'x', dueDate: '2027-01-29', repeat: 'monthly' })),
    '2027-02-28',
  );
});

test('completing a repeating task finishes it and creates the next open one', () => {
  const t = d.newTask({ id: 't1', title: 'Refill', dueDate: '2026-12-05', repeat: 'weekly' });
  const { done, next } = d.completeTask(t, '2026-12-06', () => 'next1');
  assert.deepEqual([done.done, done.doneOn], [true, '2026-12-06']);
  assert.deepEqual(
    [next.id, next.dueDate, next.done, next.title],
    ['next1', '2026-12-12', false, 'Refill'],
  );
  assert.throws(() => d.completeTask(done, TODAY, () => 'n'), /already done/);
  assert.equal(
    d.completeTask(
      d.newTask({ id: 'p', title: 'x', dueDate: TODAY, repeat: 'none' }),
      TODAY,
      () => 'n',
    ).next,
    null,
  );
});

test('only a non-repeating task can be reopened', () => {
  const once = d.completeTask(
    d.newTask({ id: 'p', title: 'x', dueDate: TODAY, repeat: 'none' }),
    TODAY,
    () => 'n',
  ).done;
  assert.equal(d.reopenTask(once).done, false);
  const weekly = d.completeTask(
    d.newTask({ id: 'w', title: 'x', dueDate: TODAY, repeat: 'weekly' }),
    TODAY,
    () => 'n',
  ).done;
  assert.throws(() => d.reopenTask(weekly), /next occurrence/);
  assert.throws(
    () => d.reopenTask(d.newTask({ id: 'o', title: 'x', dueDate: TODAY, repeat: 'none' })),
    /not done/,
  );
});

test('task validation and ordering', () => {
  assert.throws(
    () =>
      d.makeTask({
        id: 'a',
        title: '',
        dueDate: TODAY,
        repeat: 'none',
        anchorDay: 5,
        done: false,
        doneOn: null,
      }),
    /required/,
  );
  assert.throws(
    () =>
      d.makeTask({
        id: 'a',
        title: 'x',
        dueDate: TODAY,
        repeat: 'daily',
        anchorDay: 5,
        done: false,
        doneOn: null,
      }),
    RangeError,
  );
  assert.throws(
    () =>
      d.makeTask({
        id: 'a',
        title: 'x',
        dueDate: TODAY,
        repeat: 'none',
        anchorDay: 5,
        done: true,
        doneOn: null,
      }),
    /done date/,
  );
  assert.throws(() => d.parseTaskForm({ title: 'x', dueDate: null, repeat: 'none' }), /due date/);
  const open2 = d.newTask({ id: 'b', title: 'B', dueDate: '2026-12-09', repeat: 'none' });
  const open1 = d.newTask({ id: 'a', title: 'A', dueDate: '2026-12-02', repeat: 'none' });
  const done = d.completeTask(
    d.newTask({ id: 'c', title: 'C', dueDate: '2026-11-01', repeat: 'none' }),
    TODAY,
    () => 'n',
  ).done;
  assert.deepEqual(
    d.sortTasks([done, open2, open1]).map((t) => t.id),
    ['a', 'b', 'c'],
  );
  assert.ok(d.isOverdue(open1, TODAY));
  assert.ok(!d.isOverdue(open2, TODAY));
  assert.ok(!d.isOverdue(done, TODAY));
});

test('home counts bills by station and picks the earliest unfinished station', () => {
  const ctx = makeCtx();
  const r1 = received({ id: 'r1' }, ctx);
  const m1 = { ...matched(ctx), id: 'm1' };
  const q1 = { ...questioned(ctx), id: 'q1' };
  const closed = {
    ...d.advance(
      d.advance(
        d.advance(appealing(ctx), 'appealSent', {}, ctx),
        'decided',
        { outcome: 'upheld' },
        ctx,
      ),
      'closed',
      {},
      ctx,
    ),
    id: 'c1',
  };
  const voided = { ...d.advance(matched(ctx), 'void', { reason: 'dup' }, ctx), id: 'v1' };
  assert.deepEqual(d.stationCounts([r1, m1, q1, closed, voided]), [1, 1, 1, 2]);
  assert.equal(d.earliestUnfinished([r1, m1]), 0);
  assert.equal(d.earliestUnfinished([m1, q1]), 1);
  assert.equal(d.earliestUnfinished([q1, closed]), 2);
  assert.equal(d.earliestUnfinished([closed, voided]), 3);
  assert.equal(d.earliestUnfinished([]), 3);
});

test('next up is sorted by nearest user-set date, then oldest received', () => {
  const ctx = makeCtx();
  const a = received({ id: 'a', dueDate: '2026-12-20', receivedDate: '2026-11-20' }, ctx);
  const b = received({ id: 'b', dueDate: '2026-12-10', receivedDate: '2026-11-25' }, ctx);
  const c = received({ id: 'c', dueDate: null, receivedDate: '2026-10-01' }, ctx);
  const e = received({ id: 'e', dueDate: '2026-12-10', receivedDate: '2026-11-01' }, ctx);
  const f = received({ id: 'f', dueDate: null, receivedDate: '2026-10-01' }, ctx);
  assert.deepEqual(
    d.billsAtStation([a, b, c, e, f], 0).map((x) => x.id),
    ['e', 'b', 'a', 'c', 'f'],
  );
});

test('nearest date across open bills drives the one-glance line', () => {
  const ctx = makeCtx();
  const a = received({ id: 'a', dueDate: '2026-12-20' }, ctx);
  const q = { ...d.setAppealBy(questioned(ctx), '2026-12-09', ctx), id: 'q' };
  const near = d.nearestDate([a, q], TODAY);
  assert.deepEqual(
    [near.billId, near.kind, near.date, near.info.days, near.info.soon],
    ['q', 'appeal', '2026-12-09', 4, true],
  );
  assert.equal(d.nearestDate([received({ dueDate: null }, ctx)], TODAY), null);
});

test('completing an overdue repeating task schedules the next date after today', () => {
  const mk = (dueDate, repeat) => d.newTask({ id: 't1', title: 'Refill', dueDate, repeat });
  const weekly = d.completeTask(mk('2026-11-01', 'weekly'), '2026-12-05', () => 't2');
  assert.equal(weekly.next?.dueDate, '2026-12-06');
  const monthly = d.completeTask(mk('2026-08-31', 'monthly'), '2026-12-05', () => 't2');
  assert.equal(monthly.next?.dueDate, '2026-12-31');
  const onTime = d.completeTask(mk('2026-12-05', 'weekly'), '2026-12-05', () => 't2');
  assert.equal(onTime.next?.dueDate, '2026-12-12');
  assert.equal(d.completeTask(mk('2026-11-01', 'none'), '2026-12-05', () => 't2').next, null);
});

test('home bill search covers provider, recipient, dates, amounts and state across every station', () => {
  const ctx = makeCtx();
  const recipients = [
    { id: 'r1', name: 'Mum' },
    { id: 'r2', name: 'Dad' },
  ];
  const a = received(
    {
      id: 'a',
      recipientId: 'r1',
      provider: 'Lakeside Clinic',
      dueDate: '2026-12-20',
      amount: undefined,
      askedMinor: 21050,
      billedMinor: 48000,
    },
    ctx,
  );
  const b = {
    ...matched(ctx),
    id: 'b',
    recipientId: 'r2',
    provider: 'City Lab',
    billedMinor: 8400,
    askedMinor: 8400,
    dueDate: '2026-12-15',
  };
  const c = {
    ...d.setAppealBy(questioned(ctx), '2026-12-09', ctx),
    id: 'c',
    recipientId: 'r2',
    provider: 'City Lab',
    billedMinor: 7700,
    askedMinor: 7700,
  };
  const dPaid = {
    ...d.advance(
      d.advance(matched(ctx), 'pay', {}, ctx),
      'paid',
      { payment: { date: TODAY, amountMinor: 6000, method: 'cash', note: '' } },
      ctx,
    ),
    id: 'paid',
    recipientId: null,
    provider: 'Other Clinic',
    billedMinor: 6000,
    askedMinor: 6000,
  };
  const ids = (list) => list.map((x) => x.id);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, '')), []);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, '  LAKESIDE ')), ['a']);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, 'mum')), ['a']);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, 'city lab')), ['c', 'b']);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, '210.50')), ['a']);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, '2026-12-09')), ['c']);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, 'paid')), ['paid']);
  assert.deepEqual(ids(d.searchBills([a, b, c, dPaid], recipients, 'zzz')), []);
});
