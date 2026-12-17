import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import {
  TODAY,
  acceptedQuote,
  customer,
  draftQuote,
  invoicedState,
  sentQuote,
} from './fixtures.mjs';

const dep = (over = {}) => ({
  id: 'p1',
  quoteId: 'q1',
  invoiceId: null,
  kind: 'deposit',
  amountMinor: 10000,
  date: '2026-12-04',
  method: 'cash',
  note: '',
  ...over,
});
const pay = (over = {}) => dep({ id: 'p2', invoiceId: 'i1', kind: 'payment', ...over });

test('a deposit is recorded on an accepted quote', () => {
  const ctx = { quote: acceptedQuote(), invoice: null, payments: [], today: TODAY };
  assert.equal(d.recordPayment(dep(), ctx).amountMinor, 10000);
  assert.throws(() => d.recordPayment(dep({ amountMinor: 30501 }), ctx), /balance/);
  assert.equal(d.recordPayment(dep({ amountMinor: 30500 }), ctx).amountMinor, 30500);
  assert.throws(() => d.recordPayment(dep({ amountMinor: 0 }), ctx), RangeError);
  assert.throws(() => d.recordPayment(dep({ date: '2027-01-01' }), ctx), /future/);
  assert.throws(() => d.recordPayment(dep({ method: 'bitcoin' }), ctx), RangeError);
  assert.throws(() => d.recordPayment(dep(), { ...ctx, quote: sentQuote() }), /accepted/);
  assert.throws(() => d.recordPayment(dep({ quoteId: 'other' }), ctx), /another quote/);
});

test('deposits already recorded reduce what can still be recorded', () => {
  const ctx = {
    quote: acceptedQuote(),
    invoice: null,
    payments: [dep({ amountMinor: 30000 })],
    today: TODAY,
  };
  assert.equal(d.recordPayment(dep({ id: 'p3', amountMinor: 500 }), ctx).amountMinor, 500);
  assert.throws(() => d.recordPayment(dep({ id: 'p3', amountMinor: 501 }), ctx), /balance/);
});

test('balance is total minus deposits minus payments', () => {
  const { invoice, quote } = invoicedState();
  const payments = d.attachDeposits([dep({ amountMinor: 10000 })], quote.id, invoice.id);
  assert.equal(payments[0].invoiceId, 'i1');
  assert.equal(d.balanceMinor(invoice, payments), 20500);
  const more = [...payments, pay({ amountMinor: 5000 })];
  assert.equal(d.balanceMinor(invoice, more), 15500);
  assert.equal(d.paidMinor(more, 'q1'), 15000);
  assert.equal(d.paidMinor(more, 'nope'), 0);
});

test('attaching deposits does not change the originals', () => {
  const original = [dep()];
  const moved = d.attachDeposits(original, 'q1', 'i1');
  assert.equal(original[0].invoiceId, null);
  assert.equal(moved[0].invoiceId, 'i1');
  assert.equal(d.attachDeposits([dep({ quoteId: 'other' })], 'q1', 'i1')[0].invoiceId, null);
});

test('invoice status moves open, part paid, paid', () => {
  const { invoice } = invoicedState();
  assert.equal(d.invoiceStatus(invoice, []), 'open');
  assert.equal(d.invoiceStatus(invoice, [pay({ amountMinor: 1 })]), 'partly');
  assert.equal(d.invoiceStatus(invoice, [pay({ amountMinor: 30499 })]), 'partly');
  assert.equal(d.invoiceStatus(invoice, [pay({ amountMinor: 30500 })]), 'paid');
  assert.equal(d.invoiceStatus({ ...invoice, voided: { on: TODAY, reason: 'x' } }, []), 'void');
});

test('payments go on an invoice that is not void and cannot overpay', () => {
  const { invoice, quote } = invoicedState();
  const ctx = { quote, invoice, payments: [], today: TODAY };
  assert.equal(d.recordPayment(pay({ amountMinor: 30500 }), ctx).kind, 'payment');
  assert.throws(() => d.recordPayment(pay({ amountMinor: 30501 }), ctx), /balance/);
  assert.throws(() => d.recordPayment(pay({ invoiceId: 'other' }), ctx), /not void/);
  assert.throws(
    () =>
      d.recordPayment(pay(), {
        ...ctx,
        invoice: { ...invoice, voided: { on: TODAY, reason: 'x' } },
      }),
    /not void/,
  );
  assert.throws(() => d.recordPayment(pay(), { ...ctx, invoice: null }), /not void/);
  assert.throws(() => d.recordPayment(dep(), ctx), /accepted/);
});

test('voiding an invoice needs a reason, keeps its number and is blocked while money is recorded', () => {
  const { invoice } = invoicedState();
  const v = d.voidInvoice(invoice, { on: TODAY, reason: 'Wrong customer' }, []);
  assert.equal(v.voided.reason, 'Wrong customer');
  assert.equal(v.label, 'INV-0007');
  assert.equal(v.number, 7);
  assert.throws(() => d.voidInvoice(invoice, { on: TODAY, reason: '' }, []), /required/);
  assert.throws(() => d.voidInvoice(invoice, { on: TODAY, reason: 'x' }, [pay()]), /payments/);
  assert.throws(() => d.voidInvoice(v, { on: TODAY, reason: 'again' }, []), /already void/);
});

test('home figures: to collect, deposits held, invoiced this month', () => {
  const { invoice, quote } = invoicedState();
  const open = { ...quote, id: 'q2', number: 2, invoiceId: null, status: 'accepted' };
  const payments = [
    pay({ amountMinor: 5000 }),
    dep({ id: 'p9', quoteId: 'q2', amountMinor: 7000 }),
  ];
  const old = { ...invoice, id: 'i0', number: 1, quoteId: 'q0', createdOn: '2026-11-20' };
  const voided = {
    ...invoice,
    id: 'iv',
    number: 2,
    quoteId: 'qv',
    voided: { on: TODAY, reason: 'x' },
  };
  const f = d.homeFigures([quote, open], [invoice, old, voided], payments, TODAY);
  assert.equal(f.toCollectMinor, 25500 + 30500); // invoice minus 50.00, plus the untouched November invoice
  assert.equal(f.depositsHeldMinor, 7000);
  assert.equal(f.invoicedThisMonthMinor, 30500);
});

test('job status chips', () => {
  const { invoice, quote } = invoicedState();
  assert.equal(d.jobStatus(sentQuote(), undefined, []), 'sent');
  assert.equal(d.jobStatus(quote, invoice, []), 'invoiced');
  assert.equal(d.jobStatus(quote, invoice, [pay({ amountMinor: 100 })]), 'partly');
  assert.equal(d.jobStatus(quote, invoice, [pay({ amountMinor: 30500 })]), 'paid');
  assert.equal(d.jobStatus(quote, { ...invoice, voided: { on: TODAY, reason: 'x' } }, []), 'void');
  assert.deepEqual(
    d.sortedJobs([{ number: 1 }, { number: 3 }, { number: 2 }]).map((q) => q.number),
    [3, 2, 1],
  );
});

test('home job search and status filter find jobs by number, customer, title, address and phone digits', () => {
  const { invoice, quote } = invoicedState();
  const q2 = draftQuote({
    id: 'q2',
    number: 2,
    customerId: 'c2',
    title: 'Bathroom fan',
    jobAddress: '14 Pine St',
  });
  const q3 = {
    ...sentQuote(),
    id: 'q3',
    number: 3,
    customerId: 'c1',
    title: 'Water heater',
    jobAddress: '22 Bay Rd',
  };
  const c2 = {
    id: 'c2',
    name: 'M. Chen',
    phone: '(555) 011-0200',
    email: 'm@example.com',
    address: '14 Pine St',
  };
  const customers = [customer, c2];
  const invoices = [invoice];
  const jobs = [q3, q2, quote];
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '').map((q) => q.number),
    [3, 2, 1],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], 'Q-0002').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '  m. chen ').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], 'BATHROOM').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '14 pine').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], 'jo rivera').map((q) => q.number),
    [3, 1],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '555 011').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '5550199').map((q) => q.number),
    [3, 1],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '', 'draft').map((q) => q.number),
    [2],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '', 'sent').map((q) => q.number),
    [3],
  );
  assert.deepEqual(
    d.filterJobs(jobs, customers, invoices, [], '', 'invoiced').map((q) => q.number),
    [1],
  );
  assert.deepEqual(
    d
      .filterJobs(jobs, customers, invoices, [pay({ amountMinor: 100 })], '', 'partly')
      .map((q) => q.number),
    [1],
  );
  assert.deepEqual(
    d
      .filterJobs(jobs, customers, invoices, [pay({ amountMinor: 30500 })], '', 'paid')
      .map((q) => q.number),
    [1],
  );
  assert.deepEqual(d.filterJobs(jobs, customers, invoices, [], 'chen', 'sent'), []);
  assert.deepEqual(d.filterJobs(jobs, customers, invoices, [], 'zzz'), []);
});
