import type { DateKey } from './dates.ts';

export type TravelMode = 'BOTH' | 'ARRIVAL' | 'DEPARTURE' | 'NEITHER';
export const TRAVEL_MODES: readonly TravelMode[] = ['BOTH', 'ARRIVAL', 'DEPARTURE', 'NEITHER'];
export const TRAVEL_MODE_LABELS: Readonly<Record<TravelMode, string>> = {
  BOTH: 'Both days', ARRIVAL: 'Arrival only', DEPARTURE: 'Departure only', NEITHER: 'Neither',
};

export type WindowType = 'ROLLING' | 'CALENDAR_YEAR' | 'FIXED';
export const WINDOW_TYPES: readonly WindowType[] = ['ROLLING', 'CALENDAR_YEAR', 'FIXED'];
export const WINDOW_LABELS: Readonly<Record<WindowType, string>> = {
  ROLLING: 'Rolling', CALENDAR_YEAR: 'Calendar year', FIXED: 'Fixed dates',
};

export type RuleWindow =
  | { readonly type: 'ROLLING'; readonly days: number }
  | { readonly type: 'CALENDAR_YEAR' }
  | { readonly type: 'FIXED'; readonly start: DateKey; readonly end: DateKey };

export type RuleState = 'WITHIN' | 'NEAR' | 'AT_LIMIT' | 'OVER';
export const RULE_STATE_LABELS: Readonly<Record<RuleState, string>> = {
  WITHIN: 'Within', NEAR: 'Near limit', AT_LIMIT: 'At limit', OVER: 'Over',
};

export interface Trip {
  readonly id: string;
  /** ISO 3166-1 alpha-2 code. */
  readonly place: string;
  readonly entry: DateKey;
  /** null while the person is still there: an open trip counts through today. */
  readonly exit: DateKey | null;
  readonly note: string;
  readonly planned: boolean;
}

export interface Rule {
  readonly id: string;
  readonly name: string;
  readonly places: readonly string[];
  readonly limitDays: number;
  readonly window: RuleWindow;
  readonly travelMode: TravelMode;
}

export interface Account {
  readonly id: string;
  readonly label: string;
  /** ISO 4217 code. */
  readonly currency: string;
}

export interface BalanceEntry {
  readonly id: string;
  readonly accountId: string;
  readonly date: DateKey;
  /** Minor units of the account's currency. */
  readonly balanceMinor: number;
}

export interface Rate {
  readonly year: number;
  /** The foreign currency. The rate converts one unit of it into the home currency. */
  readonly currency: string;
  /** Rate multiplied by 1,000,000. */
  readonly rateMicros: number;
}

export interface Settings {
  /** Days left at or under which a rule reads "Near limit". A display choice, not a rule. */
  readonly nearDays: number;
  readonly homeCurrency: string;
  /** In minor units of the home currency. */
  readonly thresholdMinor: number | null;
  readonly setupDone: boolean;
}

export const DEFAULT_SETTINGS: Settings = { nearDays: 14, homeCurrency: 'USD', thresholdMinor: null, setupDone: false };

export interface BackupData {
  readonly settings: Settings;
  readonly rules: readonly Rule[];
  readonly trips: readonly Trip[];
  readonly accounts: readonly Account[];
  readonly entries: readonly BalanceEntry[];
  readonly rates: readonly Rate[];
}
