import { assertDateKey } from './dates.ts';
import { MAX_BPS, MAX_MONEY_MINOR, MAX_QTY_HUNDREDTHS } from './money.ts';
import { normalizePrefix } from './numbers.ts';
import { totalsOf } from './totals.ts';
import {
  ACCEPT_METHODS, LINE_KINDS, MAX_LINES, MAX_NOTE, MAX_TEXT, PAY_KINDS, PAY_METHODS, QUOTE_STATUSES,
  type Acceptance, type Counters, type Customer, type Line, type Payment, type PriceItem, type Quote, type Settings,
  type Tombstone, type VoidRecord,
} from './types.ts';

interface TextRule { readonly required?: boolean; readonly max?: number }

/** Trims text, enforces a length cap and rejects control characters other than newlines in long text. */
export function cleanText(value: string, label: string, rule: TextRule = {}): string {
  if (typeof value !== 'string') throw new RangeError(`${label} must be text`);
  const text = value.trim();
  if (rule.required && !text) throw new RangeError(`${label} is required`);
  if (text.length > (rule.max ?? MAX_TEXT)) throw new RangeError(`${label} is too long`);
  // eslint-disable-next-line no-control-regex -- rejecting control characters on purpose
  if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)) throw new RangeError(`${label} has characters that cannot be stored`);
  return text;
}

export function cleanId(value: string, label = 'Id'): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} is not valid`);
  return value;
}

function intIn(value: number, min: number, max: number, label: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(`${label} is out of range`);
  return value;
}

function oneOf<T extends string>(value: string, options: readonly T[], label: string): T {
  const found = options.find((o) => o === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}

export function makeCustomer(c: Customer): Customer {
  const email = cleanText(c.email, 'Email', { max: 120 });
  if (email && !/^[^\s@]+@[^\s@]+$/.test(email)) throw new RangeError('Email does not look right');
  return {
    id: cleanId(c.id), name: cleanText(c.name, 'Customer name', { required: true, max: 80 }),
    phone: cleanText(c.phone, 'Phone', { max: 40 }), email, address: cleanText(c.address, 'Address', { max: MAX_TEXT }),
  };
}

export function makePriceItem(item: PriceItem): PriceItem {
  const priceMinor = item.priceMinor === null ? null : intIn(item.priceMinor, 0, MAX_MONEY_MINOR, 'Price');
  return {
    id: cleanId(item.id), name: cleanText(item.name, 'Item name', { required: true, max: 60 }),
    kind: oneOf(item.kind, LINE_KINDS, 'Kind'), unit: cleanText(item.unit, 'Unit', { required: true, max: 12 }), priceMinor,
  };
}

export function makeLine(line: Line): Line {
  return {
    id: cleanId(line.id), kind: oneOf(line.kind, LINE_KINDS, 'Kind'),
    description: cleanText(line.description, 'Description', { required: true, max: 120 }),
    qtyHundredths: intIn(line.qtyHundredths, 1, MAX_QTY_HUNDREDTHS, 'Quantity'),
    unit: cleanText(line.unit, 'Unit', { required: true, max: 12 }),
    unitPriceMinor: intIn(line.unitPriceMinor, 0, MAX_MONEY_MINOR, 'Unit price'),
  };
}

export function makeAcceptance(a: Acceptance): Acceptance {
  return {
    name: cleanText(a.name, 'Name', { required: true, max: 80 }), date: assertDateKey(a.date),
    method: oneOf(a.method, ACCEPT_METHODS, 'Method'), note: cleanText(a.note, 'Note', { max: MAX_TEXT }),
  };
}

export function makeVoid(v: VoidRecord): VoidRecord {
  return { on: assertDateKey(v.on), reason: cleanText(v.reason, 'Reason', { required: true, max: MAX_TEXT }) };
}

export function makeSettings(s: Settings): Settings {
  if (typeof s.setupDone !== 'boolean') throw new RangeError('Settings are not valid');
  const currency = cleanText(s.currency, 'Currency', { required: true, max: 3 }).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) throw new RangeError('Currency is a 3-letter code like USD');
  return {
    businessName: cleanText(s.businessName, 'Business name', { max: 80 }), phone: cleanText(s.phone, 'Phone', { max: 40 }),
    address: cleanText(s.address, 'Address', { max: MAX_TEXT }), invoicePrefix: normalizePrefix(s.invoicePrefix),
    terms: cleanText(s.terms, 'Terms', { max: MAX_NOTE }), currency, setupDone: s.setupDone,
  };
}

export function makeCounters(c: Counters): Counters {
  return { nextQuote: intIn(c.nextQuote, 1, 9_999_999, 'Quote counter'), nextInvoice: intIn(c.nextInvoice, 1, 9_999_999, 'Invoice counter') };
}

export function makeTombstone(t: Tombstone): Tombstone {
  return { number: intIn(t.number, 1, 9_999_999, 'Number'), deletedOn: assertDateKey(t.deletedOn) };
}

/** Shape check only. Whether a payment fits the quote's balance is decided in invoice.ts. */
export function makePayment(p: Payment): Payment {
  return {
    id: cleanId(p.id), quoteId: cleanId(p.quoteId), invoiceId: p.invoiceId === null ? null : cleanId(p.invoiceId),
    kind: oneOf(p.kind, PAY_KINDS, 'Payment type'), amountMinor: intIn(p.amountMinor, 1, MAX_MONEY_MINOR, 'Amount'),
    date: assertDateKey(p.date), method: oneOf(p.method, PAY_METHODS, 'Method'), note: cleanText(p.note, 'Note', { max: MAX_TEXT }),
  };
}

function assertStatusFields(q: Quote): void {
  const { status } = q;
  const needSent = status === 'sent' || status === 'accepted' || status === 'declined' || status === 'invoiced';
  const bad = (what: string): never => { throw new RangeError(`A ${status} quote ${what}`); };
  if (needSent && q.sentOn === null) bad('needs a sent date');
  if (status === 'draft' && (q.sentOn || q.acceptance || q.declinedOn || q.voided || q.invoiceId)) bad('cannot have these fields set');
  if (status === 'sent' && (q.acceptance || q.declinedOn || q.voided || q.invoiceId)) bad('cannot have these fields set');
  if (status === 'accepted' && (!q.acceptance || q.declinedOn || q.voided || q.invoiceId)) bad('needs an acceptance record only');
  if (status === 'declined' && (!q.declinedOn || q.acceptance || q.voided || q.invoiceId)) bad('needs a declined date only');
  if (status === 'invoiced' && (!q.acceptance || !q.invoiceId || q.declinedOn || q.voided)) bad('needs an acceptance record and an invoice');
  if (status === 'void' && (!q.voided || q.invoiceId)) bad('needs a void reason and no invoice');
}

/** Full validation of a quote and its status fields. Returns a normalised copy. */
export function makeQuote(q: Quote): Quote {
  const status = oneOf(q.status, QUOTE_STATUSES, 'Status');
  if (!Array.isArray(q.lines) || q.lines.length > MAX_LINES) throw new RangeError('A quote has at most 60 lines');
  const lines = q.lines.map(makeLine);
  if (new Set(lines.map((l) => l.id)).size !== lines.length) throw new RangeError('Line ids must be unique');
  const clean: Quote = {
    id: cleanId(q.id), number: intIn(q.number, 1, 9_999_999, 'Quote number'), customerId: cleanId(q.customerId, 'Customer'),
    jobAddress: cleanText(q.jobAddress, 'Job address', { max: MAX_TEXT }), title: cleanText(q.title, 'Job title', { max: 80 }), status, lines,
    discountMinor: intIn(q.discountMinor, 0, MAX_MONEY_MINOR, 'Discount'), taxBps: intIn(q.taxBps, 0, MAX_BPS, 'Tax rate'),
    notes: cleanText(q.notes, 'Notes', { max: MAX_NOTE }), createdOn: assertDateKey(q.createdOn),
    sentOn: q.sentOn === null ? null : assertDateKey(q.sentOn), declinedOn: q.declinedOn === null ? null : assertDateKey(q.declinedOn),
    acceptance: q.acceptance === null ? null : makeAcceptance(q.acceptance), voided: q.voided === null ? null : makeVoid(q.voided),
    invoiceId: q.invoiceId === null ? null : cleanId(q.invoiceId),
  };
  assertStatusFields(clean);
  totalsOf(lines, clean.discountMinor, clean.taxBps);
  return clean;
}
