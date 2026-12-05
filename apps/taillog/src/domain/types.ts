import type { DateKey } from './dates.ts';

/** One aircraft. The owner types every value; TailLog never looks anything up. */
export interface Aircraft {
  readonly id: string;
  /** Registration / tail number as the owner writes it, upper-cased. */
  readonly tail: string;
  readonly makeModel: string;
  readonly serial: string;
  readonly engineNote: string;
  /** Latest tach reading in integer tenths of an hour. */
  readonly tachTenths: number;
  /** Date of the latest tach reading. */
  readonly tachDate: DateKey;
  /** "Due soon" starts when this many tenths of an hour remain (default 100 = 10.0 hr). */
  readonly leadTenths: number;
  /** "Due soon" starts when this many days remain (default 30). */
  readonly leadDays: number;
}

/** A recurring item the owner wants to track, due by hours, by calendar months, or both. */
export interface MaintItem {
  readonly id: string;
  readonly aircraftId: string;
  readonly name: string;
  /** Interval in integer tenths of an hour, or null. */
  readonly intervalTenths: number | null;
  /** Interval in whole calendar months, or null. */
  readonly intervalMonths: number | null;
  /** When true the calendar due date moves to the last day of its month. */
  readonly endOfMonth: boolean;
  readonly lastDoneDate: DateKey | null;
  readonly lastDoneTenths: number | null;
  /** True for an item created from a starter template until the owner has saved it. */
  readonly starter: boolean;
  readonly notes: string;
}

/** One line of the owner's personal maintenance record. Not the official logbook. */
export interface LogEntry {
  readonly id: string;
  readonly aircraftId: string;
  readonly date: DateKey;
  readonly tachTenths: number;
  readonly description: string;
  readonly performedBy: string;
  /** Free text, exactly as the owner copies it from the mechanic's sign-off. */
  readonly certNumber: string;
  /** Items this entry satisfied; each one's last-done values were reset when it was logged. */
  readonly itemIds: readonly string[];
  readonly notes: string;
}

export const TACH_KINDS = ['reading', 'correction'] as const;
export type TachKind = (typeof TACH_KINDS)[number];

export const TACH_KIND_LABELS: Readonly<Record<TachKind, string>> = {
  reading: 'Reading',
  correction: 'Corrected reading',
};

/** Every tach figure the owner has entered, so a decrease is always visible, never silent. */
export interface TachReading {
  readonly id: string;
  readonly aircraftId: string;
  readonly date: DateKey;
  readonly tenths: number;
  readonly kind: TachKind;
}

export const MAX_TAIL = 12;
export const MAX_NAME = 80;
export const MAX_SHORT = 80;
export const MAX_TEXT = 500;
export const MAX_INTERVAL_MONTHS = 240;
export const MAX_ITEM_IDS = 200;
export const DEFAULT_LEAD_TENTHS = 100;
export const DEFAULT_LEAD_DAYS = 30;
export const MAX_LEAD_TENTHS = 10_000;
export const MAX_LEAD_DAYS = 365;
