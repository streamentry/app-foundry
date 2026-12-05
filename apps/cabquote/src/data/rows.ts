import {
  makeCustomer, makePayment, makePriceItem, makeQuote, makeSettings, makeTombstone, makeVoid, DEFAULT_COUNTERS,
  type AcceptMethod, type Counters, type Customer, type Invoice, type Line, type LineKind, type Payment, type PayKind, type PayMethod,
  type PriceItem, type Quote, type QuoteStatus, type Settings, type Tombstone,
} from '../domain/index.ts';
import { readSnapshot as readSnap } from '../domain/read.ts';
import type { Txn } from './db';

/** Row shapes as stored, and the mappers between rows and validated domain records. */

export interface SettingsRow {
  business_name: string; phone: string; address: string; invoice_prefix: string; terms: string; currency: string;
  setup_done: number; next_quote: number; next_invoice: number;
}
export interface CustomerRow { id: string; name: string; phone: string; email: string; address: string }
export interface ItemRow { id: string; name: string; kind: LineKind; unit: string; price_minor: number | null }
export interface QuoteRow {
  id: string; number: number; customer_id: string; job_address: string; title: string; status: QuoteStatus; discount_minor: number;
  tax_bps: number; notes: string; created_on: string; sent_on: string | null; declined_on: string | null; accepted_name: string | null;
  accepted_on: string | null; accepted_method: AcceptMethod | null; accepted_note: string | null; void_on: string | null;
  void_reason: string | null; invoice_id: string | null;
}
export interface LineRow { id: string; quote_id: string; kind: LineKind; description: string; qty_hundredths: number; unit: string; unit_price_minor: number }
export interface InvoiceRow { id: string; number: number; label: string; quote_id: string; created_on: string; snapshot: string; void_on: string | null; void_reason: string | null }
export interface PaymentRow { id: string; quote_id: string; invoice_id: string | null; kind: PayKind; amount_minor: number; date: string; method: PayMethod; note: string }

export const toSettings = (r: SettingsRow): Settings => makeSettings({
  businessName: r.business_name, phone: r.phone, address: r.address, invoicePrefix: r.invoice_prefix, terms: r.terms,
  currency: r.currency, setupDone: r.setup_done === 1,
});
export const toCounters = (r: SettingsRow | null): Counters => (r ? { nextQuote: r.next_quote, nextInvoice: r.next_invoice } : DEFAULT_COUNTERS);
export const toCustomer = (r: CustomerRow): Customer => makeCustomer({ id: r.id, name: r.name, phone: r.phone, email: r.email, address: r.address });
export const toItem = (r: ItemRow): PriceItem => makePriceItem({ id: r.id, name: r.name, kind: r.kind, unit: r.unit, priceMinor: r.price_minor });
export const toTombstone = (r: { number: number; deleted_on: string }): Tombstone => makeTombstone({ number: r.number, deletedOn: r.deleted_on });
export const toPayment = (r: PaymentRow): Payment => makePayment({
  id: r.id, quoteId: r.quote_id, invoiceId: r.invoice_id, kind: r.kind, amountMinor: r.amount_minor, date: r.date, method: r.method, note: r.note,
});

export function toQuote(r: QuoteRow, lines: readonly LineRow[]): Quote {
  const toLine = (l: LineRow): Line => ({
    id: l.id, kind: l.kind, description: l.description, qtyHundredths: l.qty_hundredths, unit: l.unit, unitPriceMinor: l.unit_price_minor,
  });
  return makeQuote({
    id: r.id, number: r.number, customerId: r.customer_id, jobAddress: r.job_address, title: r.title, status: r.status, lines: lines.map(toLine),
    discountMinor: r.discount_minor, taxBps: r.tax_bps, notes: r.notes, createdOn: r.created_on, sentOn: r.sent_on, declinedOn: r.declined_on,
    acceptance: r.accepted_name !== null && r.accepted_on !== null && r.accepted_method !== null
      ? { name: r.accepted_name, date: r.accepted_on, method: r.accepted_method, note: r.accepted_note ?? '' } : null,
    voided: r.void_on !== null && r.void_reason !== null ? makeVoid({ on: r.void_on, reason: r.void_reason }) : null,
    invoiceId: r.invoice_id,
  });
}

export function toInvoice(r: InvoiceRow): Invoice {
  return {
    id: r.id, number: r.number, label: r.label, quoteId: r.quote_id, createdOn: r.created_on, snapshot: readSnap(JSON.parse(r.snapshot)),
    voided: r.void_on !== null && r.void_reason !== null ? makeVoid({ on: r.void_on, reason: r.void_reason }) : null,
  };
}

export async function insertQuote(txn: Txn, q: Quote): Promise<void> {
  const a = q.acceptance;
  await txn.runAsync(
    `INSERT INTO quotes (id, number, customer_id, job_address, title, status, discount_minor, tax_bps, notes, created_on, sent_on, declined_on,
      accepted_name, accepted_on, accepted_method, accepted_note, void_on, void_reason, invoice_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [q.id, q.number, q.customerId, q.jobAddress, q.title, q.status, q.discountMinor, q.taxBps, q.notes, q.createdOn, q.sentOn, q.declinedOn,
      a?.name ?? null, a?.date ?? null, a?.method ?? null, a?.note ?? null, q.voided?.on ?? null, q.voided?.reason ?? null, q.invoiceId],
  );
  await insertLines(txn, q);
}

export async function insertLines(txn: Txn, q: Quote): Promise<void> {
  let position = 0;
  for (const l of q.lines) {
    await txn.runAsync(
      'INSERT INTO quote_lines (id, quote_id, position, kind, description, qty_hundredths, unit, unit_price_minor) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [l.id, q.id, position, l.kind, l.description, l.qtyHundredths, l.unit, l.unitPriceMinor],
    );
    position += 1;
  }
}

export async function insertInvoice(txn: Txn, i: Invoice): Promise<void> {
  await txn.runAsync(
    'INSERT INTO invoices (id, number, label, quote_id, created_on, snapshot, void_on, void_reason) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [i.id, i.number, i.label, i.quoteId, i.createdOn, JSON.stringify(i.snapshot), i.voided?.on ?? null, i.voided?.reason ?? null],
  );
}

export async function insertPayment(txn: Txn, p: Payment): Promise<void> {
  await txn.runAsync(
    'INSERT INTO payments (id, quote_id, invoice_id, kind, amount_minor, date, method, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [p.id, p.quoteId, p.invoiceId, p.kind, p.amountMinor, p.date, p.method, p.note],
  );
}

export async function insertCustomer(txn: Txn, c: Customer, now: string): Promise<void> {
  await txn.runAsync(
    `INSERT INTO customers (id, name, phone, email, address, created_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, phone=excluded.phone, email=excluded.email, address=excluded.address`,
    [c.id, c.name, c.phone, c.email, c.address, now],
  );
}

export async function writeSettings(txn: Txn, s: Settings, c: Counters): Promise<void> {
  await txn.runAsync(
    `INSERT INTO settings (id, business_name, phone, address, invoice_prefix, terms, currency, setup_done, next_quote, next_invoice)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET business_name=excluded.business_name, phone=excluded.phone, address=excluded.address,
       invoice_prefix=excluded.invoice_prefix, terms=excluded.terms, currency=excluded.currency, setup_done=excluded.setup_done,
       next_quote=excluded.next_quote, next_invoice=excluded.next_invoice`,
    [s.businessName, s.phone, s.address, s.invoicePrefix, s.terms, s.currency, s.setupDone ? 1 : 0, c.nextQuote, c.nextInvoice],
  );
}
