export type ResultState = 'pending' | 'done' | 'skipped' | 'issue';
export const RESULT_STATES: readonly ResultState[] = ['pending', 'done', 'skipped', 'issue'];

export type SkipReason = 'noAccess' | 'supplies' | 'time' | 'clientRequest' | 'other';
export const SKIP_REASONS: readonly SkipReason[] = ['noAccess', 'supplies', 'time', 'clientRequest', 'other'];
export const SKIP_REASON_LABEL: Readonly<Record<SkipReason, string>> = {
  noAccess: 'No access',
  supplies: 'Supplies',
  time: 'Time',
  clientRequest: 'Client request',
  other: 'Other',
};

export interface Site {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly contactName: string;
  readonly contactPhone: string;
  readonly contactEmail: string;
  /** Bit n set: weekday n (0 = Sunday) is expected. */
  readonly weekdays: number;
  /** Expected window, minutes since midnight. Both null or both set; end before start means overnight. */
  readonly windowStart: number | null;
  readonly windowEnd: number | null;
  /** First date the site counts for missed-day derivation. */
  readonly startDate: string;
}

export interface Area {
  readonly id: string;
  readonly siteId: string;
  readonly name: string;
  readonly position: number;
}

export interface Task {
  readonly id: string;
  readonly siteId: string;
  readonly areaId: string;
  readonly name: string;
  readonly position: number;
}

/** A task as it stood when the visit started. Later checklist edits never change it. */
export interface TaskResult {
  readonly taskId: string;
  readonly areaName: string;
  readonly taskName: string;
  readonly position: number;
  readonly state: ResultState;
  readonly skipReason: SkipReason | null;
  readonly note: string;
}

export interface Addendum {
  readonly id: string;
  readonly visitId: string;
  readonly text: string;
  /** Epoch milliseconds. */
  readonly at: number;
}

export interface Visit {
  readonly id: string;
  readonly siteId: string;
  /** Local date the visit started. */
  readonly date: string;
  readonly cleaner: string;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly durationMinutes: number | null;
  readonly notes: string;
  readonly voidReason: string | null;
  readonly voidedAt: number | null;
  readonly results: readonly TaskResult[];
  readonly addenda: readonly Addendum[];
}

export type VisitStatus = 'inProgress' | 'unfinished' | 'done' | 'doneWithIssues' | 'void';

/** State of a site for one day, as shown on Home and in History. */
export type DayState = 'notExpected' | 'expected' | 'inProgress' | 'unfinished' | 'done' | 'doneWithIssues' | 'missed';

export interface VisitCounts {
  readonly done: number;
  readonly skipped: number;
  readonly issues: number;
  readonly pending: number;
  readonly total: number;
}

export const UNFINISHED_AFTER_MS = 24 * 60 * 60 * 1000;
export const REPORT_DISCLAIMER =
  "Generated from the cleaner's own records on this device. Times are as recorded by the phone. Not independently verified.";
