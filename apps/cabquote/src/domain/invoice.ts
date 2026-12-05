import { formatQuoteLabel, takeInvoiceNumber } from './numbers.ts';
import { markInvoiced, quoteTotals } from './quote.ts';
import { totalsOf } from './totals.ts';
import type {
  Counters, Customer, Invoice, InvoiceSnapshot, InvoiceStatus, Payment, Quote, Settings, VoidRecord,
} from './types.ts';
import { cleanId, makePayment, makeVoid } from './validate.ts';

/** Sum of every deposit and payment recorded against a quote (and so against its invoice). */
export function paidMinor(payments: readonly Payment[], quoteId: string): number {
  return payments.filter((p) => p.quoteId === quoteId).reduce((sum, p) => sum + p.amountMinor, 0);
}

/** Balance = total - recorded deposits - recorded payments. */
export function balanceMinor(invoice: Invoice, payments: readonly Payment[]): number {
  return invoice.snapshot.totals.totalMinor - paidMinor(payments, invoice.quoteId);
}

export function invoiceStatus(invoice: Invoice, payments: readonly Payment[]): InvoiceStatus {
  if (invoice.voided) return 'void';
  const paid = paidMinor(payments, invoice.quoteId);
  if (paid >= invoice.snapshot.totals.totalMinor) return 'paid';
  return paid > 0 ? 'partly' : 'open';
}

function snapshotOf(quote: Quote, customer: Customer, settings: Settings): InvoiceSnapshot {
  if (!quote.acceptance) throw new RangeError('The quote has no acceptance record');
  return {
    businessName: settings.businessName, businessPhone: settings.phone, businessAddress: settings.address, terms: settings.terms,
    currency: settings.currency, customerName: customer.name, customerPhone: customer.phone, customerEmail: customer.email,
    customerAddress: customer.address, quoteLabel: formatQuoteLabel(quote.number), jobAddress: quote.jobAddress, title: quote.title,
    notes: quote.notes, lines: quote.lines.map((l) => ({ ...l })), discountMinor: quote.discountMinor, taxBps: quote.taxBps,
    acceptance: { ...quote.acceptance }, totals: quoteTotals(quote),
  };
}

export interface InvoiceInput {
  readonly invoiceId: string;
  readonly quote: Quote;
  readonly customer: Customer;
  readonly settings: Settings;
  readonly counters: Counters;
  readonly today: string;
}

export interface InvoiceResult {
  readonly invoice: Invoice;
  readonly quote: Quote;
  readonly counters: Counters;
}

/** Makes one numbered invoice from an accepted quote as an immutable snapshot and advances the counter. */
export function buildInvoice(input: InvoiceInput): InvoiceResult {
  const { quote, customer, settings, counters, today } = input;
  if (quote.status !== 'accepted') throw new RangeError('Only an accepted quote can become an invoice');
  if (quote.customerId !== customer.id) throw new RangeError('The customer does not match the quote');
  if (quote.lines.length === 0 || quoteTotals(quote).totalMinor <= 0) throw new RangeError('The total must be more than zero');
  const taken = takeInvoiceNumber(counters, settings);
  const invoice: Invoice = {
    id: cleanId(input.invoiceId), number: taken.number, label: taken.label, quoteId: quote.id, createdOn: today,
    snapshot: snapshotOf(quote, customer, settings), voided: null,
  };
  return { invoice, quote: markInvoiced(quote, invoice.id), counters: taken.counters };
}

/** True when the stored snapshot totals match its own lines. A mismatch means the data was changed by hand. */
export function snapshotIsConsistent(s: InvoiceSnapshot): boolean {
  try {
    const t = totalsOf(s.lines, s.discountMinor, s.taxBps);
    return t.subtotalMinor === s.totals.subtotalMinor && t.discountMinor === s.totals.discountMinor
      && t.taxableMinor === s.totals.taxableMinor && t.taxMinor === s.totals.taxMinor && t.totalMinor === s.totals.totalMinor;
  } catch {
    return false;
  }
}

export interface PaymentContext {
  readonly quote: Quote;
  readonly invoice: Invoice | null;
  readonly payments: readonly Payment[];
  readonly today: string;
}

/**
 * Checks a deposit or payment against its quote or invoice. A deposit belongs to an accepted quote without an invoice;
 * a payment belongs to an open (not void) invoice. Neither can take the balance below zero. Records only: no money moves.
 */
export function recordPayment(payment: Payment, ctx: PaymentContext): Payment {
  const p = makePayment(payment);
  if (p.quoteId !== ctx.quote.id) throw new RangeError('The record belongs to another quote');
  if (p.date > ctx.today) throw new RangeError('The date cannot be in the future');
  if (p.kind === 'deposit') {
    if (ctx.quote.status !== 'accepted' || p.invoiceId !== null) throw new RangeError('A deposit can be recorded on an accepted quote');
  } else if (!ctx.invoice || ctx.invoice.voided || p.invoiceId !== ctx.invoice.id) {
    throw new RangeError('A payment can be recorded on an invoice that is not void');
  }
  const total = ctx.invoice ? ctx.invoice.snapshot.totals.totalMinor : quoteTotals(ctx.quote).totalMinor;
  const remaining = total - paidMinor(ctx.payments, ctx.quote.id);
  if (p.amountMinor > remaining) throw new RangeError('That is more than the balance still owed');
  return p;
}

/** Void needs a reason. Recorded payments must be removed first so a void invoice never carries money. */
export function voidInvoice(invoice: Invoice, record: VoidRecord, payments: readonly Payment[]): Invoice {
  if (invoice.voided) throw new RangeError('This invoice is already void');
  if (paidMinor(payments, invoice.quoteId) > 0) throw new RangeError('Remove the recorded payments before voiding this invoice');
  return { ...invoice, voided: makeVoid(record) };
}

/** Deposits move onto the invoice when it is made. Returns new payment records; the inputs are not changed. */
export function attachDeposits(payments: readonly Payment[], quoteId: string, invoiceId: string): readonly Payment[] {
  return payments.map((p) => (p.quoteId === quoteId && p.invoiceId === null ? { ...p, invoiceId } : p));
}
