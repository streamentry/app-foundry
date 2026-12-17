/**
 * Quote lifecycle. DRAFT -> SENT -> ACCEPTED or DECLINED. Any quote that is not accepted can be voided with a
 * reason. Only drafts can be edited or deleted; an accepted quote is read-only and a change is a duplicate.
 * Numbers come from one counter that only goes up; a deleted draft leaves a tombstone so its number is skipped.
 */
import { assertDateKey, type DateKey } from './dates.ts';
import { quoteTotals } from './pricing.ts';
import { MAX_NUMBER, type Acceptance, type Quote, type Status, type Tombstone } from './types.ts';
import { makeAcceptance, makeDecline, makeQuote, makeTombstone, makeVoid } from './validate.ts';

/** Allowed next statuses. Accepted and void are terminal. */
export const TRANSITIONS: Readonly<Record<Status, readonly Status[]>> = {
  draft: ['sent', 'void'],
  sent: ['accepted', 'declined', 'void'],
  accepted: [],
  declined: ['void'],
  void: [],
};

export const canTransition = (from: Status, to: Status): boolean => TRANSITIONS[from].includes(to);
export const isEditable = (q: Pick<Quote, 'status'>): boolean => q.status === 'draft';

function assertTransition(q: Quote, to: Status): void {
  if (canTransition(q.status, to)) return;
  if (q.status === 'accepted')
    throw new RangeError('An accepted quote is read-only. Duplicate it to make a change');
  if (q.status === 'void') throw new RangeError('A void quote cannot change status');
  throw new RangeError(`A ${q.status} quote cannot become ${to}`);
}

/** "PB-0001". The prefix is the one stored on the quote. */
export const formatQuoteNumber = (prefix: string, n: number): string =>
  `${prefix}-${String(n).padStart(4, '0')}`;
export const quoteLabel = (q: Pick<Quote, 'prefix' | 'number'>): string =>
  formatQuoteNumber(q.prefix, q.number);

/** The number the next quote receives: past the stored counter and every used or deleted number. */
export function nextQuoteNumber(
  stored: number,
  quotes: readonly Pick<Quote, 'number'>[],
  tombstones: readonly Tombstone[],
): number {
  return Math.max(
    stored,
    1,
    ...quotes.map((q) => q.number + 1),
    ...tombstones.map((t) => t.number + 1),
  );
}

export type NewQuote = Omit<
  Quote,
  'number' | 'prefix' | 'status' | 'createdOn' | 'sentOn' | 'acceptance' | 'decline' | 'voided'
>;

export function createQuote(
  prefix: string,
  number: number,
  input: NewQuote,
  today: DateKey,
): Quote {
  if (number > MAX_NUMBER) throw new RangeError('Every quote number has been used');
  return makeQuote({
    ...input,
    prefix,
    number,
    status: 'draft',
    createdOn: today,
    sentOn: null,
    acceptance: null,
    decline: null,
    voided: null,
  });
}

/** Replaces a draft's content. The id, number, prefix and creation date never change here. */
export function editDraft(q: Quote, input: Partial<NewQuote>): Quote {
  if (!isEditable(q))
    throw new RangeError('Only a draft can be edited. Duplicate this quote to change it');
  return makeQuote({ ...q, ...input, id: q.id });
}

export function sendQuote(q: Quote, sentOn: DateKey): Quote {
  assertTransition(q, 'sent');
  if (q.rooms.length === 0) throw new RangeError('Add at least one room before sending');
  if (q.discountMinor > quoteTotals(q).subtotalMinor)
    throw new RangeError('The discount is more than the quote subtotal');
  return makeQuote({ ...q, status: 'sent', sentOn: assertDateKey(sentOn) });
}

export function acceptQuote(q: Quote, acceptance: Acceptance): Quote {
  assertTransition(q, 'accepted');
  return makeQuote({ ...q, status: 'accepted', acceptance: makeAcceptance(acceptance) });
}

export function declineQuote(q: Quote, declinedOn: DateKey, note: string): Quote {
  assertTransition(q, 'declined');
  return makeQuote({ ...q, status: 'declined', decline: makeDecline({ declinedOn, note }) });
}

export function voidQuote(q: Quote, voidedOn: DateKey, reason: string): Quote {
  assertTransition(q, 'void');
  return makeQuote({
    ...q,
    status: 'void',
    voided: makeVoid({ voidedOn, reason, from: q.status as Exclude<Status, 'void'> }),
  });
}

/** Deleting is only for drafts. The returned tombstone must be stored with the deletion. */
export function deleteDraft(q: Quote, deletedOn: DateKey): Tombstone {
  if (q.status !== 'draft')
    throw new RangeError(
      'Only a draft can be deleted. Void it instead and the number stays on record',
    );
  return makeTombstone({ number: q.number, deletedOn });
}

/** A new draft with the same content, fresh ids and the next number. Works from any status. */
export function duplicateQuote(
  source: Quote,
  newId: string,
  number: number,
  prefix: string,
  today: DateKey,
  makeId: (prefix: string) => string,
): Quote {
  const rooms = source.rooms.map((r) => ({
    ...r,
    id: makeId('room'),
    openings: r.openings.map((o) => ({ ...o, id: makeId('op') })),
  }));
  const content: NewQuote = {
    id: newId,
    customerName: source.customerName,
    phone: source.phone,
    address: source.address,
    currency: source.currency,
    unit: source.unit,
    discountMinor: source.discountMinor,
    taxBps: source.taxBps,
    laborMode: source.laborMode,
    hourlyRateMinor: source.hourlyRateMinor,
    rates: source.rates,
    paint: source.paint,
    rooms,
  };
  return createQuote(prefix, number, content, today);
}

const contentOf = (q: Quote): string =>
  JSON.stringify([
    q.id,
    q.number,
    q.prefix,
    q.customerName,
    q.phone,
    q.address,
    q.currency,
    q.unit,
    q.discountMinor,
    q.taxBps,
    q.laborMode,
    q.hourlyRateMinor,
    q.rates,
    q.paint,
    q.rooms,
    q.createdOn,
  ]);

/**
 * Guards a storage write. Draft to draft may change content (but never the number, prefix or creation date, and
 * never the currency or unit once there are rooms); any other write must be an allowed status transition that leaves
 * the content exactly as it was and keeps earlier records.
 */
export function assertValidUpdate(previous: Quote, next: Quote): void {
  if (
    previous.id !== next.id ||
    previous.number !== next.number ||
    previous.prefix !== next.prefix ||
    previous.createdOn !== next.createdOn
  ) {
    throw new RangeError('A quote number, prefix and creation date can never change');
  }
  if (previous.status === next.status) {
    if (previous.status !== 'draft') throw new RangeError('Only a draft can be edited');
    if (
      previous.rooms.length > 0 &&
      (previous.currency !== next.currency || previous.unit !== next.unit)
    ) {
      throw new RangeError('The currency and unit cannot change once a quote has rooms');
    }
    return;
  }
  assertTransition(previous, next.status);
  if (contentOf(previous) !== contentOf(next))
    throw new RangeError('Content cannot change while the status changes');
  const history = (q: Quote) => JSON.stringify([q.sentOn, q.acceptance, q.decline]);
  if (previous.status !== 'draft' && history(previous) !== history(next))
    throw new RangeError('Earlier records cannot change');
}

/** Checks the never-reuse rule: unique numbers, and a counter past every one of them. */
export function assertNumberIntegrity(
  nextNumber: number,
  quotes: readonly Quote[],
  tombstones: readonly Tombstone[],
): void {
  const numbers = [...quotes.map((q) => q.number), ...tombstones.map((t) => t.number)];
  if (new Set(numbers).size !== numbers.length)
    throw new RangeError('Two quotes or deleted drafts share a number');
  if (numbers.some((n) => n >= nextNumber))
    throw new RangeError('The next quote number would reuse an existing one');
}

/** Numbers missing from the quote list are explained by a deleted draft. Returns the label text. */
export const deletedLabel = (prefix: string, number: number): string =>
  `${formatQuoteNumber(prefix, number)} deleted draft`;

export type QuoteFilter = 'all' | Status;

/**
 * Narrows the quote list for the home screen. The query matches the quote number, customer, phone,
 * address or room names, ignoring case and surrounding spaces. Results keep the caller's order.
 */
export function filterQuotes(
  quotes: readonly Quote[],
  query: string,
  status: QuoteFilter = 'all',
): Quote[] {
  const needle = query.trim().toLocaleLowerCase();
  return quotes.filter((q) => {
    if (status !== 'all' && q.status !== status) return false;
    if (!needle) return true;
    const fields = [
      quoteLabel(q),
      q.customerName,
      q.phone,
      q.address,
      ...q.rooms.map((r) => r.name),
    ];
    return fields.some((field) => field.toLocaleLowerCase().includes(needle));
  });
}
