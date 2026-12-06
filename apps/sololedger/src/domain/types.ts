/** SoloLedger record types. Money is integer minor units, tax rates are integer basis points, dates are YYYY-MM-DD keys. */

export const ENTRY_KINDS = ['income', 'expense'] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];
export const KIND_LABELS: Readonly<Record<EntryKind, string>> = { income: 'Income', expense: 'Expense' };

export const TAX_MODES = ['includes', 'excludes'] as const;
export type TaxMode = (typeof TAX_MODES)[number];
export const TAX_MODE_LABELS: Readonly<Record<TaxMode, string>> = { includes: 'Includes tax', excludes: 'Excludes tax' };

export const ENTRY_STATUSES = ['active', 'void'] as const;
export type EntryStatus = (typeof ENTRY_STATUSES)[number];
export const STATUS_LABELS: Readonly<Record<EntryStatus, string>> = { active: 'Active', void: 'Void' };

export const QUARTER_EVENT_KINDS = ['closed', 'reopened'] as const;
export type QuarterEventKind = (typeof QUARTER_EVENT_KINDS)[number];

export const MAX_TEXT = 300;
export const MAX_RATES = 20;
export const MAX_CATEGORIES = 40;

export interface Settings {
  readonly businessName: string;
  /** Three upper-case letters, like USD. Locked once entries exist so totals never mix currencies. */
  readonly currency: string;
  /** 1 to 12. The month in which quarter 1 starts. Locked once a quarter has been closed. */
  readonly fiscalStartMonth: number;
  readonly setupDone: boolean;
}

export interface Counters {
  readonly nextEntry: number;
}

/** A rate the owner set. Presets only: every entry stores its own basis points. */
export interface TaxRate {
  readonly id: string;
  readonly name: string;
  readonly bps: number;
}

export interface Category {
  readonly id: string;
  readonly name: string;
}

export interface VoidRecord {
  readonly on: string;
  readonly reason: string;
}

export interface Entry {
  readonly id: string;
  /** Reference number, assigned once and never reused. */
  readonly number: number;
  readonly date: string;
  readonly kind: EntryKind;
  readonly description: string;
  readonly categoryId: string;
  /** The amount as typed: the gross when taxMode is includes, the net when it is excludes. */
  readonly amountMinor: number;
  readonly taxBps: number;
  readonly taxMode: TaxMode;
  readonly method: string;
  readonly note: string;
  readonly status: EntryStatus;
  readonly voided: VoidRecord | null;
  /** The earlier entry this one corrects, if any. */
  readonly adjustsId: string | null;
}

export interface QuarterEvent {
  readonly id: string;
  /** The first day of the quarter, YYYY-MM-01. */
  readonly quarterStart: string;
  readonly kind: QuarterEventKind;
  readonly on: string;
  /** Required for a reopen. Empty for a close. */
  readonly reason: string;
}

export interface Amounts {
  readonly netMinor: number;
  readonly taxMinor: number;
  readonly grossMinor: number;
}

export interface QuarterTotals {
  readonly incomeNetMinor: number;
  readonly expenseNetMinor: number;
  readonly taxCollectedMinor: number;
  readonly taxPaidMinor: number;
  /** Collected minus paid, for the owner's records. */
  readonly taxPositionMinor: number;
  readonly profitBeforeTaxMinor: number;
  readonly activeCount: number;
  readonly voidCount: number;
}

export const DEFAULT_SETTINGS: Settings = { businessName: '', currency: 'USD', fiscalStartMonth: 1, setupDone: false };
export const DEFAULT_COUNTERS: Counters = { nextEntry: 1 };

export const STARTER_CATEGORIES: readonly Category[] = [
  { id: 'cat-sales', name: 'Sales' },
  { id: 'cat-fees', name: 'Fees' },
  { id: 'cat-supplies', name: 'Supplies' },
  { id: 'cat-travel', name: 'Travel' },
  { id: 'cat-equipment', name: 'Equipment' },
  { id: 'cat-rent', name: 'Rent' },
  { id: 'cat-phone', name: 'Phone' },
  { id: 'cat-other', name: 'Other' },
];

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
] as const;
