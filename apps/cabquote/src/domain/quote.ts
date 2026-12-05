import { newId } from './dates.ts';
import { totalsOf } from './totals.ts';
import { MAX_LINES, type Acceptance, type Line, type Payment, type Quote, type QuoteStatus, type Totals, type VoidRecord } from './types.ts';
import { makeAcceptance, makeLine, makeQuote, makeVoid } from './validate.ts';

export interface NewQuoteInput {
  readonly id: string;
  readonly number: number;
  readonly customerId: string;
  readonly jobAddress: string;
  readonly title: string;
  readonly createdOn: string;
}

export function newQuote(input: NewQuoteInput): Quote {
  return makeQuote({
    ...input, status: 'draft', lines: [], discountMinor: 0, taxBps: 0, notes: '', sentOn: null, declinedOn: null,
    acceptance: null, voided: null, invoiceId: null,
  });
}

export const quoteTotals = (q: Pick<Quote, 'lines' | 'discountMinor' | 'taxBps'>): Totals => totalsOf(q.lines, q.discountMinor, q.taxBps);

function assertDraft(q: Quote): void {
  if (q.status !== 'draft') throw new RangeError('Only a draft can be changed. Make a copy as a new quote instead.');
}

/** Replaces the draft's details. The result is validated, so a discount above the subtotal is refused. */
export function updateDraft(q: Quote, patch: Partial<Pick<Quote, 'customerId' | 'jobAddress' | 'title' | 'discountMinor' | 'taxBps' | 'notes'>>): Quote {
  assertDraft(q);
  return makeQuote({ ...q, ...patch });
}

export function addLine(q: Quote, line: Line): Quote {
  assertDraft(q);
  if (q.lines.length >= MAX_LINES) throw new RangeError('A quote has at most 60 lines');
  return makeQuote({ ...q, lines: [...q.lines, makeLine(line)] });
}

export function replaceLine(q: Quote, line: Line): Quote {
  assertDraft(q);
  if (!q.lines.some((l) => l.id === line.id)) throw new RangeError('That line is no longer on the quote');
  return makeQuote({ ...q, lines: q.lines.map((l) => (l.id === line.id ? makeLine(line) : l)) });
}

/** Removes a line. A discount larger than the new subtotal is lowered to the subtotal so the removal still works. */
export function removeLine(q: Quote, lineId: string): Quote {
  assertDraft(q);
  if (!q.lines.some((l) => l.id === lineId)) throw new RangeError('That line is no longer on the quote');
  const lines = q.lines.filter((l) => l.id !== lineId);
  const subtotal = totalsOf(lines, 0, 0).subtotalMinor;
  return makeQuote({ ...q, lines, discountMinor: Math.min(q.discountMinor, subtotal) });
}

/** A new draft with the same customer, address, title and lines. The original is not touched. */
export function copyAsNewDraft(q: Quote, input: { readonly id: string; readonly number: number; readonly createdOn: string }): Quote {
  const lines = q.lines.map((l, i) => ({ ...l, id: `${newId('ln')}x${i}` }));
  return makeQuote({
    ...newQuote({ ...input, customerId: q.customerId, jobAddress: q.jobAddress, title: q.title }),
    lines, discountMinor: q.discountMinor, taxBps: q.taxBps, notes: q.notes,
  });
}

export function markSent(q: Quote, on: string): Quote {
  if (q.status !== 'draft') throw new RangeError('Only a draft can be sent');
  if (q.lines.length === 0) throw new RangeError('Add at least one line before sending');
  if (quoteTotals(q).totalMinor <= 0) throw new RangeError('The total must be more than zero to send');
  return makeQuote({ ...q, status: 'sent', sentOn: on });
}

/** Records the customer's acceptance. It is a note of what the customer said, not an electronic signature. */
export function acceptQuote(q: Quote, acceptance: Acceptance, today: string): Quote {
  if (q.status !== 'sent') throw new RangeError('Only a sent quote can be accepted');
  const record = makeAcceptance(acceptance);
  if (record.date > today) throw new RangeError('The acceptance date cannot be in the future');
  if (q.sentOn !== null && record.date < q.sentOn) throw new RangeError('The acceptance date cannot be before the quote was sent');
  return makeQuote({ ...q, status: 'accepted', acceptance: record });
}

export function declineQuote(q: Quote, on: string): Quote {
  if (q.status !== 'sent') throw new RangeError('Only a sent quote can be declined');
  return makeQuote({ ...q, status: 'declined', declinedOn: on });
}

/** Any quote that has not become an invoice can be voided with a reason. A quote with deposits must have them removed first. */
export function voidQuote(q: Quote, record: VoidRecord, payments: readonly Payment[]): Quote {
  if (q.status === 'invoiced') throw new RangeError('An invoiced quote cannot be voided. Void the invoice instead.');
  if (q.status === 'void') throw new RangeError('This quote is already void');
  if (payments.some((p) => p.quoteId === q.id)) throw new RangeError('Remove the recorded deposits before voiding this quote');
  return makeQuote({ ...q, status: 'void', voided: makeVoid(record) });
}

export function markInvoiced(q: Quote, invoiceId: string): Quote {
  if (q.status !== 'accepted') throw new RangeError('Only an accepted quote can become an invoice');
  return makeQuote({ ...q, status: 'invoiced', invoiceId });
}

const NEXT_STATUS: Readonly<Record<QuoteStatus, readonly QuoteStatus[]>> = {
  draft: ['draft', 'sent', 'void'],
  sent: ['sent', 'accepted', 'declined', 'void'],
  accepted: ['accepted', 'invoiced', 'void'],
  declined: ['declined', 'void'],
  invoiced: [],
  void: [],
};

/** Throws unless a stored quote may move from one status to the next (staying put is allowed). */
export function assertStatusTransition(from: QuoteStatus, to: QuoteStatus): void {
  if (!NEXT_STATUS[from].includes(to)) throw new RangeError(`A ${from} quote cannot become ${to}`);
}

export const isEditable = (q: Quote): boolean => q.status === 'draft';
