import { balanceMinor, invoiceStatus, paidMinor } from './invoice.ts';
import { formatRatePercent, plainMinor } from './money.ts';
import { formatQuoteLabel } from './numbers.ts';
import { quoteTotals } from './quote.ts';
import {
  ACCEPT_LABELS, INVOICE_STATUS_LABELS, PAY_KIND_LABELS, PAY_LABELS, type Customer, type Invoice, type Payment, type Quote, type Tombstone,
} from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'Type', 'Number', 'Status', 'Customer', 'Job address', 'Title', 'Date', 'Subtotal', 'Discount', 'Tax rate %', 'Tax', 'Total',
  'Paid', 'Balance', 'Person', 'Method', 'Note', 'Void reason',
] as const;

const blank = (): string[] => CSV_HEADER.map(() => '');

function quoteRow(q: Quote, customer: Customer | undefined, payments: readonly Payment[]): string[] {
  const t = quoteTotals(q);
  const row = blank();
  const set = (name: (typeof CSV_HEADER)[number], v: string) => { row[CSV_HEADER.indexOf(name)] = v; };
  set('Type', 'Quote'); set('Number', formatQuoteLabel(q.number)); set('Status', q.status); set('Customer', customer?.name ?? '');
  set('Job address', q.jobAddress); set('Title', q.title); set('Date', q.createdOn); set('Subtotal', plainMinor(t.subtotalMinor));
  set('Discount', plainMinor(t.discountMinor)); set('Tax rate %', formatRatePercent(q.taxBps)); set('Tax', plainMinor(t.taxMinor));
  set('Total', plainMinor(t.totalMinor)); set('Paid', plainMinor(paidMinor(payments, q.id)));
  if (q.acceptance) {
    set('Person', q.acceptance.name); set('Method', ACCEPT_LABELS[q.acceptance.method]); set('Note', q.acceptance.note);
  }
  set('Void reason', q.voided?.reason ?? '');
  return row;
}

function invoiceRow(i: Invoice, payments: readonly Payment[]): string[] {
  const s = i.snapshot;
  const row = blank();
  const set = (name: (typeof CSV_HEADER)[number], v: string) => { row[CSV_HEADER.indexOf(name)] = v; };
  set('Type', 'Invoice'); set('Number', i.label); set('Status', INVOICE_STATUS_LABELS[invoiceStatus(i, payments)]);
  set('Customer', s.customerName); set('Job address', s.jobAddress); set('Title', s.title); set('Date', i.createdOn);
  set('Subtotal', plainMinor(s.totals.subtotalMinor)); set('Discount', plainMinor(s.totals.discountMinor));
  set('Tax rate %', formatRatePercent(s.taxBps)); set('Tax', plainMinor(s.totals.taxMinor)); set('Total', plainMinor(s.totals.totalMinor));
  set('Paid', plainMinor(paidMinor(payments, i.quoteId))); set('Balance', plainMinor(i.voided ? 0 : balanceMinor(i, payments)));
  set('Void reason', i.voided?.reason ?? '');
  return row;
}

function paymentRow(p: Payment, label: string): string[] {
  const row = blank();
  const set = (name: (typeof CSV_HEADER)[number], v: string) => { row[CSV_HEADER.indexOf(name)] = v; };
  set('Type', PAY_KIND_LABELS[p.kind]); set('Number', label); set('Date', p.date); set('Total', plainMinor(p.amountMinor));
  set('Method', PAY_LABELS[p.method]); set('Note', p.note);
  return row;
}

function deletedRow(t: Tombstone): string[] {
  const row = blank();
  row[0] = 'Quote';
  row[1] = formatQuoteLabel(t.number);
  row[2] = 'deleted draft';
  row[6] = t.deletedOn;
  return row;
}

export interface CsvData {
  readonly customers: readonly Customer[];
  readonly quotes: readonly Quote[];
  readonly invoices: readonly Invoice[];
  readonly payments: readonly Payment[];
  readonly tombstones: readonly Tombstone[];
}

/** One sheet: quotes, invoices, recorded deposits and payments, and the numbers of deleted drafts. Amounts are plain 0.00 text. */
export function toCSV(d: CsvData): string {
  const customers = new Map(d.customers.map((c) => [c.id, c] as const));
  const quoteById = new Map(d.quotes.map((q) => [q.id, q] as const));
  const rows: { readonly order: number; readonly row: string[] }[] = [];
  for (const q of d.quotes) rows.push({ order: q.number, row: quoteRow(q, customers.get(q.customerId), d.payments) });
  for (const t of d.tombstones) rows.push({ order: t.number, row: deletedRow(t) });
  const sorted = rows.sort((a, b) => a.order - b.order).map((r) => r.row);
  const invoices = [...d.invoices].sort((a, b) => a.number - b.number).map((i) => invoiceRow(i, d.payments));
  const money = d.payments.map((p) => {
    const q = quoteById.get(p.quoteId);
    return paymentRow(p, q ? formatQuoteLabel(q.number) : '');
  });
  return [[...CSV_HEADER], ...sorted, ...invoices, ...money].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
