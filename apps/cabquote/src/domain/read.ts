import type {
  Acceptance, Customer, Invoice, InvoiceSnapshot, Line, Payment, PriceItem, Quote, Settings, Totals, VoidRecord,
} from './types.ts';
import { makeAcceptance, makeCustomer, makeLine, makePayment, makePriceItem, makeQuote, makeSettings, makeVoid } from './validate.ts';

/** Strict readers for unknown JSON. Each returns a validated record or throws a RangeError. */

export type Rec = Record<string, unknown>;

export function asRecord(value: unknown, label: string): Rec {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new RangeError(`${label} is not valid`);
  return value as Rec;
}
export function str(r: Rec, key: string): string {
  const v = r[key];
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is missing`);
  return v;
}
export function nullableStr(r: Rec, key: string): string | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') throw new RangeError(`Backup field ${key} is not text`);
  return v;
}
export function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
function nullableNum(r: Rec, key: string): number | null {
  const v = r[key];
  if (v === null || v === undefined) return null;
  return num(r, key);
}
function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

export function readLine(v: unknown): Line {
  const r = asRecord(v, 'Line');
  return makeLine({
    id: str(r, 'id'), kind: str(r, 'kind') as Line['kind'], description: str(r, 'description'), qtyHundredths: num(r, 'qtyHundredths'),
    unit: str(r, 'unit'), unitPriceMinor: num(r, 'unitPriceMinor'),
  });
}

function readAcceptance(v: unknown): Acceptance | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Acceptance record');
  return makeAcceptance({ name: str(r, 'name'), date: str(r, 'date'), method: str(r, 'method') as Acceptance['method'], note: str(r, 'note') });
}

function readVoid(v: unknown): VoidRecord | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'Void record');
  return makeVoid({ on: str(r, 'on'), reason: str(r, 'reason') });
}

export function readCustomer(v: unknown): Customer {
  const r = asRecord(v, 'Customer');
  return makeCustomer({ id: str(r, 'id'), name: str(r, 'name'), phone: str(r, 'phone'), email: str(r, 'email'), address: str(r, 'address') });
}

export function readPriceItem(v: unknown): PriceItem {
  const r = asRecord(v, 'Price item');
  return makePriceItem({ id: str(r, 'id'), name: str(r, 'name'), kind: str(r, 'kind') as PriceItem['kind'], unit: str(r, 'unit'), priceMinor: nullableNum(r, 'priceMinor') });
}

export function readQuote(v: unknown): Quote {
  const r = asRecord(v, 'Quote');
  return makeQuote({
    id: str(r, 'id'), number: num(r, 'number'), customerId: str(r, 'customerId'), jobAddress: str(r, 'jobAddress'), title: str(r, 'title'),
    status: str(r, 'status') as Quote['status'], lines: list(r, 'lines').map(readLine), discountMinor: num(r, 'discountMinor'),
    taxBps: num(r, 'taxBps'), notes: str(r, 'notes'), createdOn: str(r, 'createdOn'), sentOn: nullableStr(r, 'sentOn'),
    declinedOn: nullableStr(r, 'declinedOn'), acceptance: readAcceptance(r.acceptance), voided: readVoid(r.voided), invoiceId: nullableStr(r, 'invoiceId'),
  });
}

export function readPayment(v: unknown): Payment {
  const r = asRecord(v, 'Payment');
  return makePayment({
    id: str(r, 'id'), quoteId: str(r, 'quoteId'), invoiceId: nullableStr(r, 'invoiceId'), kind: str(r, 'kind') as Payment['kind'],
    amountMinor: num(r, 'amountMinor'), date: str(r, 'date'), method: str(r, 'method') as Payment['method'], note: str(r, 'note'),
  });
}

function readTotals(v: unknown): Totals {
  const r = asRecord(v, 'Totals');
  return {
    subtotalMinor: num(r, 'subtotalMinor'), discountMinor: num(r, 'discountMinor'), taxableMinor: num(r, 'taxableMinor'),
    taxMinor: num(r, 'taxMinor'), totalMinor: num(r, 'totalMinor'),
  };
}

export function readSnapshot(v: unknown): InvoiceSnapshot {
  const r = asRecord(v, 'Invoice snapshot');
  const acceptance = readAcceptance(r.acceptance);
  if (!acceptance) throw new RangeError('An invoice needs its acceptance record');
  const customer = makeCustomer({ id: 'snapshot', name: str(r, 'customerName'), phone: str(r, 'customerPhone'), email: str(r, 'customerEmail'), address: str(r, 'customerAddress') });
  return {
    businessName: str(r, 'businessName'), businessPhone: str(r, 'businessPhone'), businessAddress: str(r, 'businessAddress'), terms: str(r, 'terms'),
    currency: str(r, 'currency'), customerName: customer.name, customerPhone: customer.phone, customerEmail: customer.email,
    customerAddress: customer.address, quoteLabel: str(r, 'quoteLabel'), jobAddress: str(r, 'jobAddress'), title: str(r, 'title'),
    notes: str(r, 'notes'), lines: list(r, 'lines').map(readLine), discountMinor: num(r, 'discountMinor'), taxBps: num(r, 'taxBps'),
    acceptance, totals: readTotals(r.totals),
  };
}

export function readInvoice(v: unknown): Invoice {
  const r = asRecord(v, 'Invoice');
  return {
    id: str(r, 'id'), number: num(r, 'number'), label: str(r, 'label'), quoteId: str(r, 'quoteId'), createdOn: str(r, 'createdOn'),
    snapshot: readSnapshot(r.snapshot), voided: readVoid(r.voided),
  };
}

export function readSettings(v: unknown): Settings {
  const r = asRecord(v, 'Settings');
  return makeSettings({
    businessName: str(r, 'businessName'), phone: str(r, 'phone'), address: str(r, 'address'), invoicePrefix: str(r, 'invoicePrefix'),
    terms: str(r, 'terms'), currency: str(r, 'currency'), setupDone: bool(r, 'setupDone'),
  });
}
