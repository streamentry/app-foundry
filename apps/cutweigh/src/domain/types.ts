import type { Day } from './days.ts';

export type Unit = 'kg' | 'lb';
export type LineKind = 'cut' | 'byproduct' | 'waste';
export const KINDS: readonly LineKind[] = ['cut', 'byproduct', 'waste'];

/** How amounts of money are written. `decimals` says how many minor units make a whole: 2 for cents, 0 for yen. */
export type Money = { readonly symbol: string; readonly decimals: 0 | 2 };

export type Line = {
  readonly id: string;
  readonly kind: LineKind;
  readonly name: string;
  /** Whole grams, always above zero. */
  readonly grams: number;
  /**
   * Shelf price in minor units per kg or per lb, whichever the test uses. Null on a cut that has no price yet, always
   * null on waste. A by-product always has one, and 0 means it is given away.
   */
  readonly price: number | null;
};

export type Test = {
  readonly id: string;
  readonly item: string;
  readonly supplier: string;
  readonly date: Day;
  /** Weight in, in whole grams. */
  readonly grams: number;
  /** What it cost in total, in minor units. */
  readonly cost: number;
  readonly unit: Unit;
  readonly money: Money;
  readonly status: 'open' | 'closed';
  /** Day it was first closed. Stays when the test is opened again, so that one test is one finished task. */
  readonly closedOn: Day | null;
  /** Day of the last change. */
  readonly touchedOn: Day;
  readonly note: string;
  readonly lines: readonly Line[];
  readonly createdAt: number;
};

/** A result, or the reason why there is none. Nothing in the app shows a number in place of a reason. */
export type Said<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly why: Why };
export type Why =
  | 'nothing-weighed'
  | 'no-cuts'
  | 'no-prices'
  | 'price-missing'
  | 'byproducts-exceed-cost'
  | 'not-closed'
  | 'too-much-out'
  | 'other-money';

export const said = <T>(value: T): Said<T> => ({ ok: true, value });
export const unsaid = (why: Why): { readonly ok: false; readonly why: Why } => ({ ok: false, why });
