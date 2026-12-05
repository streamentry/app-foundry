import test from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../src/domain/index.ts';
import { TODAY, acceptance, acceptedQuote, customer, draftQuote, invoicedState, sentQuote, settings } from './fixtures.mjs';

test('draft to sent needs lines and a total above zero', () => {
  assert.equal(d.markSent(draftQuote(), '2026-12-02').status, 'sent');
  assert.equal(d.markSent(draftQuote(), '2026-12-02').sentOn, '2026-12-02');
  assert.throws(() => d.markSent(draftQuote({ lines: [] }), '2026-12-02'), /at least one line/);
  const free = draftQuote({ lines: [{ id: 'z', kind: 'fee', description: 'Free', qtyHundredths: 100, unit: 'ea', unitPriceMinor: 0 }] });
  assert.throws(() => d.markSent(free, '2026-12-02'), /more than zero/);
  assert.throws(() => d.markSent(sentQuote(), '2026-12-03'), /draft/);
});

test('accepting needs a sent quote and a valid acceptance record', () => {
  const q = d.acceptQuote(sentQuote(), acceptance, TODAY);
  assert.equal(q.status, 'accepted');
  assert.equal(q.acceptance.name, 'Jo Rivera');
  assert.equal(q.acceptance.method, 'inPerson');
  assert.throws(() => d.acceptQuote(draftQuote(), acceptance, TODAY), /sent/);
  assert.throws(() => d.acceptQuote(sentQuote(), { ...acceptance, name: ' ' }, TODAY), /required/);
  assert.throws(() => d.acceptQuote(sentQuote(), { ...acceptance, method: 'carrier pigeon' }, TODAY), RangeError);
  assert.throws(() => d.acceptQuote(sentQuote(), { ...acceptance, date: '2027-01-01' }, TODAY), /future/);
  assert.throws(() => d.acceptQuote(sentQuote(), { ...acceptance, date: '2026-12-01' }, TODAY), /before/);
  assert.throws(() => d.acceptQuote(sentQuote(), { ...acceptance, date: '2026-02-30' }, TODAY), RangeError);
});

test('declined, and every invalid transition', () => {
  assert.equal(d.declineQuote(sentQuote(), TODAY).status, 'declined');
  assert.equal(d.declineQuote(sentQuote(), TODAY).declinedOn, TODAY);
  assert.throws(() => d.declineQuote(draftQuote(), TODAY), /sent/);
  assert.throws(() => d.declineQuote(acceptedQuote(), TODAY), /sent/);
  assert.throws(() => d.acceptQuote(d.declineQuote(sentQuote(), TODAY), acceptance, TODAY), /sent/);
  assert.throws(() => d.markInvoiced(sentQuote(), 'i1'), /accepted/);
  assert.equal(d.markInvoiced(acceptedQuote(), 'i1').status, 'invoiced');
});

test('void needs a reason and is blocked for invoiced quotes and quotes holding deposits', () => {
  const rec = { on: TODAY, reason: 'Customer moved away' };
  for (const q of [draftQuote(), sentQuote(), acceptedQuote(), d.declineQuote(sentQuote(), TODAY)]) {
    const v = d.voidQuote(q, rec, []);
    assert.equal(v.status, 'void');
    assert.equal(v.voided.reason, 'Customer moved away');
  }
  assert.throws(() => d.voidQuote(draftQuote(), { on: TODAY, reason: '  ' }, []), /required/);
  assert.throws(() => d.voidQuote(invoicedState().quote, rec, []), /invoice/);
  assert.throws(() => d.voidQuote(d.voidQuote(draftQuote(), rec, []), rec, []), /already void/);
  const deposit = { id: 'p', quoteId: 'q1', invoiceId: null, kind: 'deposit', amountMinor: 100, date: TODAY, method: 'cash', note: '' };
  assert.throws(() => d.voidQuote(acceptedQuote(), rec, [deposit]), /deposits/);
});

test('status field combinations are validated', () => {
  assert.throws(() => d.makeQuote({ ...draftQuote(), status: 'accepted' }), RangeError);
  assert.throws(() => d.makeQuote({ ...sentQuote(), invoiceId: 'i1' }), RangeError);
  assert.throws(() => d.makeQuote({ ...draftQuote(), status: 'void' }), RangeError);
  assert.throws(() => d.makeQuote({ ...draftQuote(), status: 'bogus' }), RangeError);
});

test('invoice is built from an accepted quote as a numbered snapshot', () => {
  const { invoice, quote, counters } = invoicedState();
  assert.equal(invoice.label, 'INV-0007');
  assert.equal(invoice.number, 7);
  assert.equal(invoice.snapshot.totals.totalMinor, 30500);
  assert.equal(invoice.snapshot.quoteLabel, 'Q-0001');
  assert.equal(invoice.snapshot.businessName, 'Ace Plumbing');
  assert.equal(quote.status, 'invoiced');
  assert.equal(quote.invoiceId, 'i1');
  assert.deepEqual(counters, { nextQuote: 2, nextInvoice: 8 });
  assert.equal(d.snapshotIsConsistent(invoice.snapshot), true);
});

test('only an accepted quote becomes an invoice, and only once', () => {
  const base = { invoiceId: 'i9', customer, settings, counters: { nextQuote: 2, nextInvoice: 1 }, today: TODAY };
  assert.throws(() => d.buildInvoice({ ...base, quote: sentQuote() }), /accepted/);
  assert.throws(() => d.buildInvoice({ ...base, quote: invoicedState().quote }), /accepted/);
  assert.throws(() => d.buildInvoice({ ...base, quote: acceptedQuote(), customer: { ...customer, id: 'other' } }), /customer/);
});

test('the snapshot does not change when settings or the customer change later', () => {
  const quote = acceptedQuote();
  const counters = { nextQuote: 2, nextInvoice: 1 };
  const first = d.buildInvoice({ invoiceId: 'i1', quote, customer, settings, counters, today: TODAY });
  const renamed = { ...customer, name: 'Someone Else' };
  const newer = d.buildInvoice({ invoiceId: 'i2', quote, customer: renamed, settings: { ...settings, businessName: 'New Name', invoicePrefix: 'BILL' }, counters: first.counters, today: TODAY });
  assert.equal(first.invoice.snapshot.customerName, 'Jo Rivera');
  assert.equal(first.invoice.snapshot.businessName, 'Ace Plumbing');
  assert.equal(first.invoice.label, 'INV-0001');
  assert.equal(newer.invoice.label, 'BILL-0002');
  assert.notEqual(first.invoice.snapshot.lines, quote.lines);
});

test('document numbers only go up and are never reused', () => {
  const c0 = { nextQuote: 3, nextInvoice: 1 };
  const a = d.takeQuoteNumber(c0);
  const b = d.takeQuoteNumber(a.counters);
  assert.deepEqual([a.number, b.number], [3, 4]);
  assert.equal(c0.nextQuote, 3);
  assert.equal(d.formatQuoteLabel(12), 'Q-0012');
  assert.equal(d.formatInvoiceLabel('INV', 12345), 'INV-12345');
  const tombs = [{ number: 2, deletedOn: TODAY }];
  const quotes = [draftQuote({ number: 1 }), draftQuote({ id: 'q3', number: 3 })];
  assert.deepEqual(d.unexplainedQuoteGaps(quotes, tombs, { nextQuote: 4, nextInvoice: 1 }), []);
  assert.deepEqual(d.unexplainedQuoteGaps(quotes, [], { nextQuote: 4, nextInvoice: 1 }), [2]);
  assert.deepEqual(d.skippedQuoteNumbers([{ number: 5, deletedOn: TODAY }, { number: 2, deletedOn: TODAY }]), [2, 5]);
});

test('invoice prefix rules', () => {
  assert.equal(d.normalizePrefix(' inv '), 'INV');
  assert.throws(() => d.normalizePrefix(''), RangeError);
  assert.throws(() => d.normalizePrefix('TOO-LONG1'), RangeError);
  assert.throws(() => d.normalizePrefix('a b'), RangeError);
});

test('status transitions follow the quote lifecycle', () => {
  d.assertStatusTransition('draft', 'sent');
  d.assertStatusTransition('draft', 'draft');
  d.assertStatusTransition('sent', 'accepted');
  d.assertStatusTransition('accepted', 'invoiced');
  d.assertStatusTransition('declined', 'void');
  assert.throws(() => d.assertStatusTransition('draft', 'accepted'), RangeError);
  assert.throws(() => d.assertStatusTransition('sent', 'draft'), RangeError);
  assert.throws(() => d.assertStatusTransition('declined', 'sent'), RangeError);
  assert.throws(() => d.assertStatusTransition('invoiced', 'void'), RangeError);
  assert.throws(() => d.assertStatusTransition('void', 'draft'), RangeError);
});

test('restoring a backup never lowers the number counters', () => {
  const merged = d.mergeCounters({ nextQuote: 12, nextInvoice: 3 }, { nextQuote: 5, nextInvoice: 9 });
  assert.deepEqual(merged, { nextQuote: 12, nextInvoice: 9 });
  assert.deepEqual(d.mergeCounters({ nextQuote: 1, nextInvoice: 1 }, { nextQuote: 4, nextInvoice: 2 }), { nextQuote: 4, nextInvoice: 2 });
});
