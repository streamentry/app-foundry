import { isIsoInstant, minutesLate, offsetMinutesOf, offsetText, startOfMinute } from './dates.ts';
import { MAX_MONEY_MINOR, formatPercent, plainMinor } from './money.ts';
import {
  MAX_DESCRIPTION, MAX_FOLLOW_UP, MAX_PLACE, MAX_REASON, MAX_REVISIONS, MAX_TEXT,
  type Entry, type EntryInput, type ExpenseEntry, type FieldChange, type Reimbursement, type Revision, type Withdrawal,
} from './types.ts';
import { assertBps, assertSeq, cleanBlock, cleanChildren, cleanId, cleanLine } from './validate.ts';

const FUTURE_LIMIT_MS = 36 * 3_600_000;

export interface BuildContext {
  readonly id: string;
  readonly seq: number;
  readonly now: Date;
  /** The grace setting to record on a new handover. */
  readonly graceMinutes: number;
}

interface Kept {
  readonly id: string;
  readonly seq: number;
  readonly createdAt: string;
  readonly revisions: readonly Revision[];
  readonly reimbursement: Reimbursement;
}

function stamp(date: Date, label: string, now: Date, limitFuture: boolean): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) throw new RangeError(`${label} is not a valid time`);
  const iso = startOfMinute(date).toISOString();
  if (!isIsoInstant(iso)) throw new RangeError(`${label} is out of range`);
  if (limitFuture && date.getTime() > now.getTime() + FUTURE_LIMIT_MS) throw new RangeError(`${label} cannot be more than a day ahead`);
  return iso;
}

function offsetFor(input: { readonly offsetMin?: number }, date: Date): number {
  return input.offsetMin ?? offsetMinutesOf(date);
}

function assertAmount(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1) throw new RangeError('The amount must be more than zero');
  if (value > MAX_MONEY_MINOR) throw new RangeError('That amount is too large');
  return value;
}

/** Builds the entry from a form's values. Validates everything and computes the derived handover fields once. */
function fromInput(input: EntryInput, keep: Kept, graceMinutes: number, now: Date): Entry {
  const base = {
    id: cleanId(keep.id), seq: assertSeq(keep.seq), createdAt: keep.createdAt, revisions: keep.revisions, withdrawn: null,
    children: cleanChildren(input.children),
  };
  switch (input.kind) {
    case 'handover': return buildHandover(input, base, graceMinutes, now);
    case 'incident': return {
      ...base, kind: 'incident', occurredAt: stamp(input.occurredAt, 'The time', now, true), utcOffsetMin: offsetFor(input, input.occurredAt),
      category: input.category, text: cleanBlock(input.text, 'What happened', MAX_TEXT, true), followUp: cleanLine(input.followUp, 'Follow-up', MAX_FOLLOW_UP),
    };
    case 'expense': return {
      ...base, kind: 'expense', occurredAt: stamp(input.occurredAt, 'The date', now, true), utcOffsetMin: offsetFor(input, input.occurredAt),
      category: input.category, description: cleanLine(input.description, 'The description', MAX_DESCRIPTION),
      amountMinor: assertAmount(input.amountMinor), paidBy: input.paidBy, otherShareBps: assertBps(input.otherShareBps, 'The other parent share'),
      reimbursement: keep.reimbursement,
    };
    case 'note': return {
      ...base, kind: 'note', occurredAt: stamp(input.occurredAt, 'The time', now, true), utcOffsetMin: offsetFor(input, input.occurredAt),
      text: cleanBlock(input.text, 'The note', MAX_TEXT, true),
    };
  }
}

type Base = Pick<Entry, 'id' | 'seq' | 'createdAt' | 'revisions' | 'children'> & { readonly withdrawn: null };

function buildHandover(input: Extract<EntryInput, { kind: 'handover' }>, base: Base, grace: number, now: Date): Entry {
  const scheduledAt = stamp(input.scheduledAt, 'The scheduled time', now, false);
  const place = cleanLine(input.place, 'The place', MAX_PLACE);
  const common = { ...base, kind: 'handover' as const, scheduledAt, place, graceMinutes: grace };
  if (input.result === 'happened') {
    if (!input.actualAt) throw new RangeError('Enter the actual time');
    const actualAt = stamp(input.actualAt, 'The actual time', now, true);
    const lateMinutes = minutesLate(scheduledAt, actualAt);
    return {
      ...common, occurredAt: actualAt, utcOffsetMin: offsetFor(input, input.actualAt), actualAt, lateMinutes, cancelledBy: null,
      outcome: lateMinutes > grace ? 'LATE' : 'ON_TIME',
    };
  }
  if (input.actualAt) throw new RangeError('A missed or cancelled handover has no actual time');
  const offset = offsetFor(input, input.scheduledAt);
  if (input.result === 'missed') {
    return { ...common, occurredAt: scheduledAt, utcOffsetMin: offset, actualAt: null, lateMinutes: 0, cancelledBy: null, outcome: 'MISSED' };
  }
  if (!input.cancelledBy) throw new RangeError('Choose who cancelled');
  return { ...common, occurredAt: scheduledAt, utcOffsetMin: offset, actualAt: null, lateMinutes: 0, cancelledBy: input.cancelledBy, outcome: 'CANCELLED_AHEAD' };
}

export function buildEntry(input: EntryInput, ctx: BuildContext): Entry {
  const keep: Kept = { id: ctx.id, seq: ctx.seq, createdAt: ctx.now.toISOString(), revisions: [], reimbursement: 'OWED' };
  return fromInput(input, keep, ctx.graceMinutes, ctx.now);
}

/** The values the app tracks for revisions, as stable text. Field order is the display order. */
export function entryFields(e: Entry): Record<string, string> {
  const children = e.children.join(', ');
  const utcOffset = offsetText(e.utcOffsetMin);
  switch (e.kind) {
    case 'handover': return {
      scheduledAt: e.scheduledAt, actualAt: e.actualAt ?? '', place: e.place, outcome: e.outcome, cancelledBy: e.cancelledBy ?? '', children, utcOffset,
    };
    case 'incident': return { occurredAt: e.occurredAt, category: e.category, text: e.text, followUp: e.followUp, children, utcOffset };
    case 'expense': return {
      occurredAt: e.occurredAt, category: e.category, description: e.description, amount: plainMinor(e.amountMinor), paidBy: e.paidBy,
      otherShare: formatPercent(e.otherShareBps), reimbursement: e.reimbursement, children, utcOffset,
    };
    case 'note': return { occurredAt: e.occurredAt, text: e.text, children, utcOffset };
  }
}

const MONEY_FIELDS: readonly string[] = ['amount', 'paidBy', 'otherShare'];

export function isExpenseLocked(e: ExpenseEntry): boolean {
  return e.reimbursement === 'SETTLED' || e.reimbursement === 'WAIVED';
}

export function diffEntries(before: Entry, after: Entry): FieldChange[] {
  const a = entryFields(before);
  const b = entryFields(after);
  return Object.keys(b).filter((field) => a[field] !== b[field]).map((field) => ({ field, before: a[field] ?? '', after: b[field] ?? '' }));
}

export interface EditResult {
  readonly entry: Entry;
  readonly changed: boolean;
}

function addRevision(entry: Entry, next: Entry, changes: readonly FieldChange[], now: Date): Entry {
  if (entry.revisions.length >= MAX_REVISIONS) throw new RangeError('This entry has reached its limit of revisions');
  const revision: Revision = { n: entry.revisions.length + 1, at: now.toISOString(), changes };
  return { ...next, revisions: [...entry.revisions, revision] };
}

/**
 * Applies a form's values to a stored entry. The id, number, creation time and earlier revisions stay;
 * every changed field is recorded as a new revision. Nothing is overwritten silently, and nothing is
 * written when nothing changed.
 */
export function applyEdit(entry: Entry, input: EntryInput, now: Date): EditResult {
  if (entry.withdrawn) throw new RangeError('A withdrawn entry cannot be edited');
  if (input.kind !== entry.kind) throw new RangeError('An entry cannot change its type');
  const keep: Kept = {
    id: entry.id, seq: entry.seq, createdAt: entry.createdAt, revisions: entry.revisions,
    reimbursement: entry.kind === 'expense' ? entry.reimbursement : 'OWED',
  };
  const built = fromInput(input, keep, entry.kind === 'handover' ? entry.graceMinutes : 0, now);
  const next: Entry = built.occurredAt === entry.occurredAt ? { ...built, utcOffsetMin: entry.utcOffsetMin } : built;
  const changes = diffEntries(entry, next);
  if (changes.length === 0) return { entry, changed: false };
  if (entry.kind === 'expense' && isExpenseLocked(entry) && changes.some((c) => MONEY_FIELDS.includes(c.field))) {
    throw new RangeError('A settled or waived expense cannot change its amount, payer or split');
  }
  return { entry: addRevision(entry, next, changes, now), changed: true };
}

export const REIMBURSEMENT_NEXT: Readonly<Record<Reimbursement, readonly Reimbursement[]>> = {
  OWED: ['REQUESTED'],
  REQUESTED: ['SETTLED', 'DISPUTED'],
  DISPUTED: ['SETTLED', 'WAIVED'],
  SETTLED: [],
  WAIVED: [],
};

export function assertReimbursementTransition(from: Reimbursement, to: Reimbursement): void {
  if (!REIMBURSEMENT_NEXT[from].includes(to)) throw new RangeError(`An expense cannot go from ${from.toLowerCase()} to ${to.toLowerCase()}`);
}

/** Moves an expense through the reimbursement machine and records the step as a revision. */
export function transitionReimbursement(entry: Entry, to: Reimbursement, now: Date): Entry {
  if (entry.kind !== 'expense') throw new RangeError('Only an expense has a reimbursement status');
  if (entry.withdrawn) throw new RangeError('A withdrawn entry cannot change');
  assertReimbursementTransition(entry.reimbursement, to);
  const next: Entry = { ...entry, reimbursement: to };
  return addRevision(entry, next, [{ field: 'reimbursement', before: entry.reimbursement, after: to }], now);
}

/** Marks an entry withdrawn with a reason. The entry stays in the log and in reports. */
export function withdrawEntry(entry: Entry, reason: string, now: Date): Entry {
  if (entry.withdrawn) throw new RangeError('This entry is already withdrawn');
  const withdrawal: Withdrawal = { at: now.toISOString(), reason: cleanLine(reason, 'A reason', MAX_REASON, true) };
  return { ...entry, withdrawn: withdrawal };
}

/**
 * The UTC offset that applied to the values stored after revision `n` (0 is creation). A later revision that changed
 * the offset records the one it replaced, so the earliest such change after `n` holds the answer.
 */
export function offsetAfterRevision(entry: Entry, n: number): number {
  for (const rev of entry.revisions) {
    if (rev.n <= n) continue;
    const change = rev.changes.find((c) => c.field === 'utcOffset');
    if (change) return parseOffsetText(change.before) ?? entry.utcOffsetMin;
  }
  return entry.utcOffsetMin;
}

function parseOffsetText(text: string): number | null {
  const m = /^([+-])(\d{2}):(\d{2})$/.exec(text);
  return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : null;
}

/** The original values of every field that was later changed, read from the first change of each field. */
export function originalValues(entry: Entry): Record<string, string> {
  const out: Record<string, string> = {};
  for (const rev of entry.revisions) for (const c of rev.changes) if (!(c.field in out)) out[c.field] = c.before;
  return out;
}
