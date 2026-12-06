import { newId, type DateKey } from './dates.ts';
import { assertDateOpen } from './quarters.ts';
import { amountsOf } from './tax.ts';
import { makeEntry, makeVoid } from './validate.ts';
import type { Entry, QuarterEvent, VoidRecord } from './types.ts';

export interface LedgerContext {
  readonly fiscalStartMonth: number;
  readonly events: readonly QuarterEvent[];
}

export const formatEntryRef = (number: number): string => `E-${String(number).padStart(4, '0')}`;

/** An entry can be changed only while it is active and its quarter is open. */
export function assertEditable(entry: Entry, ctx: LedgerContext): void {
  if (entry.status === 'void') throw new RangeError('A void entry cannot be changed');
  assertDateOpen(entry.date, ctx.fiscalStartMonth, ctx.events);
}

/** A new active entry. Its date must fall in an open quarter. */
export function createEntry(draft: Entry, ctx: LedgerContext): Entry {
  const entry = makeEntry({ ...draft, status: 'active', voided: null });
  assertDateOpen(entry.date, ctx.fiscalStartMonth, ctx.events);
  return entry;
}

/** Applies an edit to the stored entry. Identity, number, status and the adjusted reference never change. */
export function editEntry(stored: Entry, next: Entry, ctx: LedgerContext): Entry {
  assertEditable(stored, ctx);
  const merged = makeEntry({ ...next, id: stored.id, number: stored.number, status: 'active', voided: null, adjustsId: stored.adjustsId });
  assertDateOpen(merged.date, ctx.fiscalStartMonth, ctx.events);
  return merged;
}

/** ACTIVE to VOID with a reason. A void line stays on the tape and leaves the totals. Void is final. */
export function voidEntry(entry: Entry, record: VoidRecord, ctx: LedgerContext): Entry {
  assertEditable(entry, ctx);
  return makeEntry({ ...entry, status: 'void', voided: makeVoid(record) });
}

/**
 * A reversing line for an entry: the opposite kind with the same amounts, dated in an open quarter and
 * pointing at the original. The owner can change the amounts before saving.
 */
export function adjustmentDraft(original: Entry, args: { readonly id: string; readonly number: number; readonly date: DateKey }): Entry {
  const note = `Adjusts ${formatEntryRef(original.number)}`;
  return {
    ...original, id: args.id, number: args.number, date: args.date, kind: original.kind === 'income' ? 'expense' : 'income',
    description: `${note}: ${original.description}`.slice(0, 80), note: '', status: 'active', voided: null, adjustsId: original.id,
  };
}

export const newEntryId = (): string => newId('e');

/** Gross of an entry in its own sign, for list labels. */
export const grossOf = (e: Entry): number => amountsOf(e).grossMinor;
