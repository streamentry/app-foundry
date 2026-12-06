import { localDateKey, offsetText, wallClock } from './dates.ts';
import { entryDay, sortOldestFirst } from './timeline.ts';
import { formatPercent, plainMinor } from './money.ts';
import { myShareMinor, otherShareMinor } from './ledger.ts';
import {
  EXPENSE_LABELS, FIELD_LABELS, INCIDENT_LABELS, KIND_LABELS, OUTCOME_LABELS, REIMBURSEMENT_LABELS, type Entry, type Revision, type Settings,
} from './types.ts';

/** CSV cell with spreadsheet formula-injection protection: = + - @ tab and CR get a leading apostrophe. */
export function csvCell(value: string, guard = true): string {
  const guarded = guard && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const CSV_HEADER = [
  'No.', 'Type', 'Status', 'Local date', 'Local time', 'UTC offset', 'Children', 'Outcome', 'Scheduled', 'Minutes late', 'Place',
  'Category', 'Details', 'Follow-up', 'Amount', 'Paid by', 'Other parent share %', 'Other parent share', 'Your share', 'Reimbursement',
  'Revisions', 'Revision history', 'Withdrawn reason', 'Created (UTC)',
] as const;

/** Columns the app itself writes (a signed UTC offset such as +07:00) and that no user text can reach. */
const UNGUARDED_COLUMNS: ReadonlySet<number> = new Set([CSV_HEADER.indexOf('UTC offset')]);

const timeOf = (iso: string, offset: number): string => wallClock(iso, offset).toISOString().slice(11, 16);

/** A readable one-line history of every revision of an entry. */
export function revisionText(revisions: readonly Revision[], offset: number): string {
  return revisions
    .map((r) => `#${r.n} ${localDateKey(r.at, offset)} ${timeOf(r.at, offset)}: ${r.changes.map((c) => `${FIELD_LABELS[c.field] ?? c.field} "${c.before}" to "${c.after}"`).join('; ')}`)
    .join(' | ');
}

function row(e: Entry, settings: Settings): string[] {
  const out = CSV_HEADER.map(() => '');
  const set = (name: (typeof CSV_HEADER)[number], v: string) => { out[CSV_HEADER.indexOf(name)] = v; };
  const party = (p: 'me' | 'other'): string => (p === 'me' ? 'Me' : settings.otherParentLabel);
  set('No.', String(e.seq)); set('Type', KIND_LABELS[e.kind]); set('Status', e.withdrawn ? 'Withdrawn' : 'Active');
  set('Local date', entryDay(e)); set('Local time', timeOf(e.occurredAt, e.utcOffsetMin)); set('UTC offset', offsetText(e.utcOffsetMin));
  set('Children', e.children.join('; ')); set('Revisions', String(e.revisions.length));
  set('Revision history', revisionText(e.revisions, e.utcOffsetMin)); set('Withdrawn reason', e.withdrawn?.reason ?? ''); set('Created (UTC)', e.createdAt);
  switch (e.kind) {
    case 'handover':
      set('Outcome', OUTCOME_LABELS[e.outcome]); set('Scheduled', `${localDateKey(e.scheduledAt, e.utcOffsetMin)} ${timeOf(e.scheduledAt, e.utcOffsetMin)}`);
      set('Minutes late', String(e.lateMinutes)); set('Place', e.place);
      if (e.cancelledBy) set('Details', `Cancelled by ${party(e.cancelledBy)}`);
      break;
    case 'incident': set('Category', INCIDENT_LABELS[e.category]); set('Details', e.text); set('Follow-up', e.followUp); break;
    case 'expense':
      set('Category', EXPENSE_LABELS[e.category]); set('Details', e.description); set('Amount', plainMinor(e.amountMinor));
      set('Paid by', party(e.paidBy)); set('Other parent share %', formatPercent(e.otherShareBps));
      set('Other parent share', plainMinor(otherShareMinor(e.amountMinor, e.otherShareBps)));
      set('Your share', plainMinor(myShareMinor(e.amountMinor, e.otherShareBps))); set('Reimbursement', REIMBURSEMENT_LABELS[e.reimbursement]);
      break;
    case 'note': set('Details', e.text); break;
  }
  return out;
}

/** One sheet with every entry in time order, withdrawn ones included and marked. Amounts are plain 0.00 text. */
export function toCSV(entries: readonly Entry[], settings: Settings): string {
  const rows = sortOldestFirst(entries).map((e) => row(e, settings));
  return [[...CSV_HEADER], ...rows].map((r) => r.map((v, i) => csvCell(v, !UNGUARDED_COLUMNS.has(i))).join(',')).join('\r\n') + '\r\n';
}
