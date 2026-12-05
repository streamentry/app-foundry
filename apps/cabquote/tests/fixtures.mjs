import * as d from '../src/domain/index.ts';

export const TODAY = '2026-12-05';
export const settings = { businessName: 'Ace Plumbing', phone: '555-0100', address: '1 Main St', invoicePrefix: 'INV', terms: 'Due on receipt', currency: 'USD', setupDone: true };
export const customer = { id: 'c1', name: 'Jo Rivera', phone: '555-0199', email: 'jo@example.com', address: '9 Oak Ave' };

export const lineA = { id: 'l1', kind: 'labor', description: 'Hourly labor', qtyHundredths: 250, unit: 'hr', unitPriceMinor: 12000 };
export const lineB = { id: 'l2', kind: 'parts', description: 'Copper pipe', qtyHundredths: 150, unit: 'm', unitPriceMinor: 333 };

export function draftQuote(over = {}) {
  let q = d.newQuote({ id: 'q1', number: 1, customerId: 'c1', jobAddress: '9 Oak Ave', title: 'Kitchen leak', createdOn: '2026-12-01' });
  q = d.addLine(q, lineA);
  q = d.addLine(q, lineB);
  return { ...q, ...over };
}

export function sentQuote() {
  return d.markSent(draftQuote(), '2026-12-02');
}

export const acceptance = { name: 'Jo Rivera', date: '2026-12-03', method: 'inPerson', note: 'Verbal OK' };

export function acceptedQuote() {
  return d.acceptQuote(sentQuote(), acceptance, TODAY);
}

export function invoicedState() {
  const quote = acceptedQuote();
  const res = d.buildInvoice({ invoiceId: 'i1', quote, customer, settings, counters: { nextQuote: 2, nextInvoice: 7 }, today: TODAY });
  return { ...res, customer };
}

export function fullData() {
  const { invoice, quote, counters } = invoicedState();
  const payment = { id: 'p1', quoteId: 'q1', invoiceId: 'i1', kind: 'payment', amountMinor: 10000, date: '2026-12-04', method: 'cash', note: 'Cash on site' };
  return {
    settings, counters: { nextQuote: 6, nextInvoice: counters.nextInvoice }, customers: [customer], priceItems: [{ id: 'pi1', name: 'Service call', kind: 'fee', unit: 'ea', priceMinor: null }],
    quotes: [quote], invoices: [invoice], payments: [payment], tombstones: [{ number: 5, deletedOn: '2026-12-01' }],
  };
}
