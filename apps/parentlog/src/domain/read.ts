import { assertOffset, isIsoInstant, minutesLate } from './dates.ts';
import { assertReimbursementTransition, entryFields } from './entry.ts';
import { MAX_MONEY_MINOR } from './money.ts';
import {
  EXPENSE_CATEGORIES, HANDOVER_OUTCOMES, INCIDENT_CATEGORIES, MAX_DESCRIPTION, MAX_FOLLOW_UP, MAX_GRACE_MINUTES, MAX_PLACE, MAX_REASON,
  MAX_REVISIONS, MAX_TEXT, PARTIES, REIMBURSEMENTS, type Entry, type FieldChange, type Reimbursement, type Revision, type Withdrawal,
} from './types.ts';
import { assertBps, assertSeq, cleanBlock, cleanChildren, cleanId, cleanLine } from './validate.ts';

/** Strict readers for unknown JSON (backups and stored rows). Each returns a validated record or throws a RangeError. */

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
export function num(r: Rec, key: string): number {
  const v = r[key];
  if (typeof v !== 'number') throw new RangeError(`Backup field ${key} is not a number`);
  return v;
}
export function bool(r: Rec, key: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') throw new RangeError(`Backup field ${key} is not true or false`);
  return v;
}
export function list(r: Rec, key: string): unknown[] {
  const v = r[key];
  if (!Array.isArray(v)) throw new RangeError('Backup is incomplete');
  return v;
}

function oneOf<T extends string>(value: string, allowed: readonly T[], label: string): T {
  const found = allowed.find((a) => a === value);
  if (found === undefined) throw new RangeError(`${label} is not valid`);
  return found;
}

function iso(r: Rec, key: string): string {
  const v = str(r, key);
  if (!isIsoInstant(v)) throw new RangeError(`Backup field ${key} is not a valid time`);
  return v;
}

function readChange(v: unknown): FieldChange {
  const r = asRecord(v, 'A change');
  const field = str(r, 'field');
  const before = str(r, 'before');
  const after = str(r, 'after');
  if (field.length > 30 || before.length > 700 || after.length > 700) throw new RangeError('A change is too long');
  return { field, before, after };
}

function readRevision(v: unknown): Revision {
  const r = asRecord(v, 'A revision');
  const changes = list(r, 'changes').map(readChange);
  if (changes.length < 1 || changes.length > 20) throw new RangeError('A revision has no changes or too many');
  return { n: num(r, 'n'), at: iso(r, 'at'), changes };
}

function readWithdrawal(v: unknown): Withdrawal | null {
  if (v === null || v === undefined) return null;
  const r = asRecord(v, 'A withdrawal');
  return { at: iso(r, 'at'), reason: cleanLine(str(r, 'reason'), 'A reason', MAX_REASON, true) };
}

function readBase(r: Rec) {
  const revisions = list(r, 'revisions');
  if (revisions.length > MAX_REVISIONS) throw new RangeError('An entry has too many revisions');
  const childrenRaw = list(r, 'children');
  return {
    id: cleanId(r.id), seq: assertSeq(r.seq), createdAt: iso(r, 'createdAt'), occurredAt: iso(r, 'occurredAt'),
    utcOffsetMin: assertOffset(r.utcOffsetMin), children: cleanChildren(childrenRaw), revisions: revisions.map(readRevision),
    withdrawn: readWithdrawal(r.withdrawn),
  };
}

function readHandover(r: Rec, base: ReturnType<typeof readBase>): Entry {
  const cancelled = r.cancelledBy === null ? null : oneOf(str(r, 'cancelledBy'), PARTIES, 'Cancelled by');
  const actualAt = r.actualAt === null ? null : iso(r, 'actualAt');
  const grace = num(r, 'graceMinutes');
  if (!Number.isSafeInteger(grace) || grace < 0 || grace > MAX_GRACE_MINUTES) throw new RangeError('A grace value is not valid');
  return {
    ...base, kind: 'handover', scheduledAt: iso(r, 'scheduledAt'), actualAt, place: cleanLine(str(r, 'place'), 'The place', MAX_PLACE),
    outcome: oneOf(str(r, 'outcome'), HANDOVER_OUTCOMES, 'An outcome'), lateMinutes: num(r, 'lateMinutes'), graceMinutes: grace, cancelledBy: cancelled,
  };
}

function readExpense(r: Rec, base: ReturnType<typeof readBase>): Entry {
  const amountMinor = num(r, 'amountMinor');
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 1 || amountMinor > MAX_MONEY_MINOR) throw new RangeError('An amount is not valid');
  return {
    ...base, kind: 'expense', category: oneOf(str(r, 'category'), EXPENSE_CATEGORIES, 'A category'),
    description: cleanLine(str(r, 'description'), 'The description', MAX_DESCRIPTION), amountMinor,
    paidBy: oneOf(str(r, 'paidBy'), PARTIES, 'Paid by'), otherShareBps: assertBps(r.otherShareBps, 'A share'),
    reimbursement: oneOf(str(r, 'reimbursement'), REIMBURSEMENTS, 'A reimbursement status'),
  };
}

function checkHandover(e: Extract<Entry, { kind: 'handover' }>): void {
  const happened = e.outcome === 'ON_TIME' || e.outcome === 'LATE';
  if (happened !== (e.actualAt !== null)) throw new RangeError('A handover has inconsistent times');
  if ((e.outcome === 'CANCELLED_AHEAD') !== (e.cancelledBy !== null)) throw new RangeError('A handover has inconsistent cancellation details');
  const late = e.actualAt === null ? 0 : minutesLate(e.scheduledAt, e.actualAt);
  if (e.lateMinutes !== late) throw new RangeError('A handover lateness does not match its times');
  if (happened && (e.outcome === 'LATE') !== (late > e.graceMinutes)) throw new RangeError('A handover outcome does not match its times');
  if (e.occurredAt !== (e.actualAt ?? e.scheduledAt)) throw new RangeError('A handover time does not match');
}

function checkRevisions(e: Entry): void {
  const fields = entryFields(e);
  const lastAfter = new Map<string, string>();
  let previousAt = e.createdAt;
  e.revisions.forEach((rev, index) => {
    if (rev.n !== index + 1) throw new RangeError('Revisions are out of order');
    if (rev.at < previousAt) throw new RangeError('A revision is dated before its entry');
    previousAt = rev.at;
    for (const c of rev.changes) {
      if (!(c.field in fields) || c.before === c.after) throw new RangeError('A revision changes an unknown field');
      const prior = lastAfter.get(c.field);
      if (prior !== undefined && prior !== c.before) throw new RangeError('Revisions do not follow on from each other');
      if (c.field === 'reimbursement' && e.kind === 'expense') {
        if (!REIMBURSEMENTS.some((r) => r === c.before) || !REIMBURSEMENTS.some((r) => r === c.after)) {
          throw new RangeError('A revision has an unknown reimbursement status');
        }
        assertReimbursementTransition(c.before as Reimbursement, c.after as Reimbursement);
      }
      lastAfter.set(c.field, c.after);
    }
  });
  for (const [field, after] of lastAfter) if (fields[field] !== after) throw new RangeError('Revisions do not match the current entry');
}

/** Reads one entry from JSON and checks every invariant: derived handover fields, revision chain and withdrawal. */
export function readEntry(v: unknown): Entry {
  const r = asRecord(v, 'An entry');
  const base = readBase(r);
  const kind = str(r, 'kind');
  let entry: Entry;
  switch (kind) {
    case 'handover': entry = readHandover(r, base); break;
    case 'incident':
      entry = {
        ...base, kind, category: oneOf(str(r, 'category'), INCIDENT_CATEGORIES, 'A category'),
        text: cleanBlock(str(r, 'text'), 'What happened', MAX_TEXT, true), followUp: cleanLine(str(r, 'followUp'), 'Follow-up', MAX_FOLLOW_UP),
      };
      break;
    case 'expense': entry = readExpense(r, base); break;
    case 'note': entry = { ...base, kind, text: cleanBlock(str(r, 'text'), 'The note', MAX_TEXT, true) }; break;
    default: throw new RangeError('An entry type is not valid');
  }
  if (entry.kind === 'handover') checkHandover(entry);
  checkRevisions(entry);
  if (entry.withdrawn && entry.withdrawn.at < entry.createdAt) throw new RangeError('A withdrawal is dated before its entry');
  return entry;
}
