/**
 * FlareCheck domain types. The app records what an inspector enters and counts it. It does not decide whether a
 * building meets any code, and it never says so.
 */
import type { DateKey } from './dates.ts';

export const RESULTS = ['pass', 'deficient', 'na'] as const;
export type ResultValue = (typeof RESULTS)[number];

export const RESULT_LABELS: Readonly<Record<ResultValue, string>> = { pass: 'Pass', deficient: 'Deficient', na: 'N/A' };
/** A result is always shown as a word and a glyph, never colour alone. */
export const RESULT_GLYPHS: Readonly<Record<ResultValue, string>> = { pass: '✓', deficient: '!', na: '–' };

export const SEVERITIES = ['minor', 'major', 'critical'] as const;
export type Severity = (typeof SEVERITIES)[number];
export const SEVERITY_LABELS: Readonly<Record<Severity, string>> = { minor: 'Minor', major: 'Major', critical: 'Critical' };
export const SEVERITY_RANK: Readonly<Record<Severity, number>> = { critical: 0, major: 1, minor: 2 };

export const INSPECTION_STATUSES = ['draft', 'finished'] as const;
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

export interface Site {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly contact: string;
  /** How often the inspector plans to return, in whole months (user-set). */
  readonly intervalMonths: number;
  readonly notes: string;
}

export interface ChecklistItem {
  readonly id: string;
  readonly text: string;
}

export interface ChecklistSection {
  readonly id: string;
  readonly title: string;
  readonly items: readonly ChecklistItem[];
}

export interface Template {
  readonly id: string;
  readonly name: string;
  readonly sections: readonly ChecklistSection[];
}

/** An inspection owns a snapshot of its checklist so later template edits never rewrite history. */
export interface Inspection {
  readonly id: string;
  readonly siteId: string;
  readonly templateName: string;
  readonly sections: readonly ChecklistSection[];
  readonly date: DateKey;
  readonly inspector: string;
  readonly status: InspectionStatus;
  readonly finishedOn: DateKey | null;
}

/** An inspection without its checklist snapshot: all that lists, schedules and reminders need. */
export type InspectionHead = Pick<Inspection, 'id' | 'siteId' | 'templateName' | 'date' | 'inspector' | 'status' | 'finishedOn'>;

export interface ItemResult {
  readonly inspectionId: string;
  readonly itemKey: string;
  readonly result: ResultValue;
  /** Set only when the result is deficient. */
  readonly severity: Severity | null;
  /** Set only when the result is deficient. */
  readonly note: string;
}

export interface Deficiency {
  readonly id: string;
  readonly siteId: string;
  readonly inspectionId: string;
  readonly itemKey: string;
  readonly sectionTitle: string;
  readonly itemText: string;
  readonly severity: Severity;
  readonly note: string;
  readonly foundOn: DateKey;
  readonly correctedOn: DateKey | null;
  readonly correctionNote: string;
}

export const MAX_NAME = 80;
export const MAX_ADDRESS = 200;
export const MAX_ITEM_TEXT = 200;
export const MAX_NOTE = 500;
export const MAX_SECTIONS = 30;
export const MAX_ITEMS_PER_SECTION = 60;
export const MAX_ITEMS_TOTAL = 250;
export const MIN_INTERVAL_MONTHS = 1;
export const MAX_INTERVAL_MONTHS = 120;
export const DEFAULT_INTERVAL_MONTHS = 12;
