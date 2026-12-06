/** Domain types for ParentLog. Pure data: no React Native or Expo imports. */

export type EntryKind = 'handover' | 'incident' | 'expense' | 'note';
export type Party = 'me' | 'other';
export type HandoverOutcome = 'ON_TIME' | 'LATE' | 'MISSED' | 'CANCELLED_AHEAD';
export type HandoverResult = 'happened' | 'missed' | 'cancelled';
export type IncidentCategory = 'communication' | 'schedule' | 'health' | 'school' | 'safety' | 'other';
export type ExpenseCategory = 'school' | 'medical' | 'activities' | 'clothing' | 'childcare' | 'other';
export type Reimbursement = 'OWED' | 'REQUESTED' | 'SETTLED' | 'DISPUTED' | 'WAIVED';

export const ENTRY_KINDS = ['handover', 'incident', 'expense', 'note'] as const;
export const PARTIES = ['me', 'other'] as const;
export const HANDOVER_OUTCOMES = ['ON_TIME', 'LATE', 'MISSED', 'CANCELLED_AHEAD'] as const;
export const INCIDENT_CATEGORIES = ['communication', 'schedule', 'health', 'school', 'safety', 'other'] as const;
export const EXPENSE_CATEGORIES = ['school', 'medical', 'activities', 'clothing', 'childcare', 'other'] as const;
export const REIMBURSEMENTS = ['OWED', 'REQUESTED', 'SETTLED', 'DISPUTED', 'WAIVED'] as const;

export interface FieldChange {
  readonly field: string;
  readonly before: string;
  readonly after: string;
}

export interface Revision {
  readonly n: number;
  readonly at: string;
  readonly changes: readonly FieldChange[];
}

export interface Withdrawal {
  readonly at: string;
  readonly reason: string;
}

interface EntryBase {
  readonly id: string;
  /** A number that is never reused, even after delete-all within the same install is restored from a backup. */
  readonly seq: number;
  /** UTC instant the entry was first created. Never changes. */
  readonly createdAt: string;
  /** UTC instant the thing happened. */
  readonly occurredAt: string;
  /** Device UTC offset in minutes when it happened, so a later report shows the original local time. */
  readonly utcOffsetMin: number;
  readonly children: readonly string[];
  readonly revisions: readonly Revision[];
  readonly withdrawn: Withdrawal | null;
}

export interface HandoverEntry extends EntryBase {
  readonly kind: 'handover';
  readonly scheduledAt: string;
  readonly actualAt: string | null;
  readonly place: string;
  readonly outcome: HandoverOutcome;
  readonly lateMinutes: number;
  /** The grace setting in force when the entry was made. */
  readonly graceMinutes: number;
  readonly cancelledBy: Party | null;
}

export interface IncidentEntry extends EntryBase {
  readonly kind: 'incident';
  readonly category: IncidentCategory;
  readonly text: string;
  readonly followUp: string;
}

export interface ExpenseEntry extends EntryBase {
  readonly kind: 'expense';
  readonly category: ExpenseCategory;
  readonly description: string;
  readonly amountMinor: number;
  readonly paidBy: Party;
  /** The other parent's share of the amount in basis points (10,000 = 100%). */
  readonly otherShareBps: number;
  readonly reimbursement: Reimbursement;
}

export interface NoteEntry extends EntryBase {
  readonly kind: 'note';
  readonly text: string;
}

export type Entry = HandoverEntry | IncidentEntry | ExpenseEntry | NoteEntry;

export interface HandoverInput {
  readonly kind: 'handover';
  readonly scheduledAt: Date;
  readonly actualAt: Date | null;
  readonly result: HandoverResult;
  readonly cancelledBy: Party | null;
  readonly place: string;
  readonly children: readonly string[];
  readonly offsetMin?: number;
}

export interface IncidentInput {
  readonly kind: 'incident';
  readonly occurredAt: Date;
  readonly category: IncidentCategory;
  readonly text: string;
  readonly followUp: string;
  readonly children: readonly string[];
  readonly offsetMin?: number;
}

export interface ExpenseInput {
  readonly kind: 'expense';
  readonly occurredAt: Date;
  readonly category: ExpenseCategory;
  readonly description: string;
  readonly amountMinor: number;
  readonly paidBy: Party;
  readonly otherShareBps: number;
  readonly children: readonly string[];
  readonly offsetMin?: number;
}

export interface NoteInput {
  readonly kind: 'note';
  readonly occurredAt: Date;
  readonly text: string;
  readonly children: readonly string[];
  readonly offsetMin?: number;
}

export type EntryInput = HandoverInput | IncidentInput | ExpenseInput | NoteInput;

export interface Settings {
  readonly setupDone: boolean;
  readonly otherParentLabel: string;
  readonly children: readonly string[];
  /** Whole minutes of lateness tolerated before a handover reads as late. 0 until the user sets it. */
  readonly graceMinutes: number;
  /** Saved split: the other parent's share in basis points. Null until the user sets it. */
  readonly otherShareBps: number | null;
  readonly currency: string;
}

export interface Counters {
  readonly nextSeq: number;
}

export const DEFAULT_OTHER_LABEL = 'Other parent';
export const DEFAULT_SETTINGS: Settings = {
  setupDone: false, otherParentLabel: DEFAULT_OTHER_LABEL, children: [], graceMinutes: 0, otherShareBps: null, currency: 'USD',
};
export const DEFAULT_COUNTERS: Counters = { nextSeq: 1 };

export const KIND_LABELS: Readonly<Record<EntryKind, string>> = {
  handover: 'Handover', incident: 'Incident', expense: 'Expense', note: 'Note',
};
export const INCIDENT_LABELS: Readonly<Record<IncidentCategory, string>> = {
  communication: 'Communication', schedule: 'Schedule', health: 'Health', school: 'School', safety: 'Safety', other: 'Other',
};
export const EXPENSE_LABELS: Readonly<Record<ExpenseCategory, string>> = {
  school: 'School', medical: 'Medical', activities: 'Activities', clothing: 'Clothing', childcare: 'Childcare', other: 'Other',
};
export const REIMBURSEMENT_LABELS: Readonly<Record<Reimbursement, string>> = {
  OWED: 'Owed', REQUESTED: 'Requested', SETTLED: 'Settled', DISPUTED: 'Disputed', WAIVED: 'Waived',
};
export const OUTCOME_LABELS: Readonly<Record<HandoverOutcome, string>> = {
  ON_TIME: 'On time', LATE: 'Late', MISSED: 'Missed', CANCELLED_AHEAD: 'Cancelled ahead',
};

export const FIELD_LABELS: Readonly<Record<string, string>> = {
  scheduledAt: 'Scheduled', actualAt: 'Actual time', place: 'Place', outcome: 'Outcome', cancelledBy: 'Cancelled by',
  children: 'Children', occurredAt: 'Time', category: 'Category', text: 'What happened', followUp: 'Follow-up',
  description: 'Description', amount: 'Amount', paidBy: 'Paid by', otherShare: 'Other parent share %', reimbursement: 'Reimbursement',
  utcOffset: 'UTC offset',
};

export const MAX_CHILDREN = 6;
export const MAX_CHILD_NAME = 24;
export const MAX_LABEL = 30;
export const MAX_PLACE = 60;
export const MAX_TEXT = 500;
export const MAX_FOLLOW_UP = 200;
export const MAX_DESCRIPTION = 100;
export const MAX_REASON = 200;
export const MAX_GRACE_MINUTES = 240;
export const MAX_REVISIONS = 200;
