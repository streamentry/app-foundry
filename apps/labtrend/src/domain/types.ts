/** Domain records. Values are integer mantissas at a stated number of decimals, never floats. */

export const SPANS = ['3m', '1y', 'all'] as const;
export type Span = (typeof SPANS)[number];
export const SPAN_LABELS: Readonly<Record<Span, string>> = { '3m': '3 months', '1y': '1 year', all: 'All' };

export const BANDS = ['within', 'above', 'below', 'noRange'] as const;
export type Band = (typeof BANDS)[number];
/** Plain words. The app never says abnormal, normal or risk. */
export const BAND_LABELS: Readonly<Record<Band, string>> = {
  within: 'Within your range',
  above: 'Above your range',
  below: 'Below your range',
  noRange: 'No range entered',
};

export const MED_STATES = ['active', 'stopped'] as const;
export type MedState = (typeof MED_STATES)[number];
export const MED_STATE_LABELS: Readonly<Record<MedState, string>> = { active: 'Active', stopped: 'Stopped' };

export const EVENT_KINDS = ['start', 'dose', 'stop'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const EVENT_LABELS: Readonly<Record<EventKind, string>> = { start: 'Started', dose: 'Dose changed', stop: 'Stopped' };

/** 9,999,999,999: seven whole digits at three decimals. Safe in a double and in SQLite. */
export const MAX_MANTISSA = 9_999_999_999;
export const MAX_DECIMALS = 3;
export const MAX_TEXT = 200;
export const MAX_PERSONS = 20;
export const MAX_TESTS = 1_000;
export const MAX_RESULTS = 50_000;
export const MAX_MEDICATIONS = 1_000;
export const MAX_DOSES = 60;
export const MAX_SUMMARY_TESTS = 6;

export interface Person { readonly id: string; readonly name: string }

export interface Test {
  readonly id: string;
  readonly personId: string;
  readonly name: string;
  readonly unit: string;
  /** Range copied from the user's own report, as a mantissa at `decimals`. Null when not entered. */
  readonly low: number | null;
  readonly high: number | null;
  readonly decimals: number;
}

export interface Result {
  readonly id: string;
  readonly testId: string;
  readonly date: string;
  /** The typed value times 10^decimals of its test. 5.7 at one decimal is 57. */
  readonly mantissa: number;
  /** The unit it was typed in. Results are never converted between units. */
  readonly unit: string;
  readonly lab: string;
  readonly note: string;
}

export interface DoseStep {
  readonly id: string;
  readonly date: string;
  readonly mantissa: number;
  readonly decimals: number;
}

export interface Medication {
  readonly id: string;
  readonly personId: string;
  readonly name: string;
  readonly doseUnit: string;
  readonly schedule: string;
  readonly startDate: string;
  readonly endDate: string | null;
  /** The first step is the starting dose and is dated on startDate. Later steps are dose changes. */
  readonly doses: readonly DoseStep[];
}

export interface Settings { readonly span: Span; readonly setupDone: boolean }

export const DEFAULT_SETTINGS: Settings = { span: '1y', setupDone: false };

export const STARTER_TEST_NAMES = ['HbA1c', 'LDL', 'HDL', 'eGFR', 'Creatinine', 'TSH', 'Ferritin', 'Vitamin D'] as const;
export const COMMON_UNITS = ['%', 'mg/dL', 'mmol/L', 'mL/min', 'ng/mL'] as const;
