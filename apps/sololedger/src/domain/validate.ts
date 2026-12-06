import { assertDateKey } from './dates.ts';
import { MAX_BPS, MAX_MONEY_MINOR } from './money.ts';
import { assertFiscalStart, isQuarterStart } from './quarters.ts';
import { cleanId, cleanText, intIn, oneOf } from './text.ts';
import {
  ENTRY_KINDS, ENTRY_STATUSES, QUARTER_EVENT_KINDS, TAX_MODES,
  type Category, type Counters, type Entry, type QuarterEvent, type Settings, type TaxRate, type VoidRecord,
} from './types.ts';

export function makeSettings(s: Settings): Settings {
  const currency = typeof s.currency === 'string' ? s.currency.trim().toUpperCase() : '';
  if (!/^[A-Z]{3}$/.test(currency)) throw new RangeError('The currency code is three letters, like USD');
  return {
    businessName: cleanText(s.businessName, 'Business name', { max: 80, oneLine: true }), currency,
    fiscalStartMonth: assertFiscalStart(s.fiscalStartMonth), setupDone: s.setupDone === true,
  };
}

export function makeCounters(c: Counters): Counters {
  return { nextEntry: intIn(c.nextEntry, 1, 1_000_000_000, 'The entry counter') };
}

export function makeRate(r: TaxRate): TaxRate {
  return {
    id: cleanId(r.id), name: cleanText(r.name, 'Rate name', { required: true, max: 40, oneLine: true }),
    bps: intIn(r.bps, 0, MAX_BPS, 'The rate'),
  };
}

export function makeCategory(c: Category): Category {
  return { id: cleanId(c.id), name: cleanText(c.name, 'Category name', { required: true, max: 30, oneLine: true }) };
}

export function makeVoid(v: VoidRecord): VoidRecord {
  return { on: assertDateKey(v.on), reason: cleanText(v.reason, 'Reason', { required: true, max: 200 }) };
}

/** Validates and normalises an entry. Void entries need a reason; active entries cannot carry one. */
export function makeEntry(e: Entry): Entry {
  const status = oneOf(e.status, ENTRY_STATUSES, 'Status');
  if ((status === 'void') !== (e.voided !== null)) throw new RangeError('A void entry needs a reason and an active entry cannot have one');
  return {
    id: cleanId(e.id), number: intIn(e.number, 1, 1_000_000_000, 'The entry number'), date: assertDateKey(e.date),
    kind: oneOf(e.kind, ENTRY_KINDS, 'Kind'), description: cleanText(e.description, 'Description', { required: true, max: 80, oneLine: true }),
    categoryId: cleanId(e.categoryId, 'Category'), amountMinor: intIn(e.amountMinor, 1, MAX_MONEY_MINOR, 'The amount'),
    taxBps: intIn(e.taxBps, 0, MAX_BPS, 'The tax rate'), taxMode: oneOf(e.taxMode, TAX_MODES, 'Amount type'),
    method: cleanText(e.method, 'Payment method', { max: 30, oneLine: true }), note: cleanText(e.note, 'Note', { max: 300 }),
    status, voided: e.voided === null ? null : makeVoid(e.voided), adjustsId: e.adjustsId === null ? null : cleanId(e.adjustsId, 'Adjusted entry'),
  };
}

/** Validates one quarter event against the fiscal start month. */
export function makeQuarterEvent(e: QuarterEvent, fiscalStartMonth: number): QuarterEvent {
  const kind = oneOf(e.kind, QUARTER_EVENT_KINDS, 'Quarter event');
  if (!isQuarterStart(e.quarterStart, fiscalStartMonth)) throw new RangeError('A quarter event does not match the quarter start month');
  const reason = cleanText(e.reason, 'Reason', { max: 200 });
  if (kind === 'reopened' && !reason) throw new RangeError('A reopened quarter needs a reason');
  if (kind === 'closed' && reason) throw new RangeError('A closed quarter event cannot have a reason');
  return { id: cleanId(e.id), quarterStart: e.quarterStart, kind, on: assertDateKey(e.on), reason };
}
