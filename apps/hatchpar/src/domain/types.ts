/** Amounts are whole thousandths of the item's unit ("milli"), so sums never drift. */
export type Milli = number;
export type Unit = 'portion' | 'each' | 'tray' | 'kg' | 'g' | 'lb' | 'oz' | 'L' | 'qt' | 'gal';

export interface Item {
  readonly id: string;
  readonly name: string;
  readonly unit: Unit;
  /** Smallest amount worth making at once. */
  readonly batch: Milli;
  /** The owner's guess per 100 customers, used until a day is closed. */
  readonly guess: Milli;
  /** Days a leftover may still be used, chosen by the owner. 0: same day only. */
  readonly keeps: number;
  readonly createdAt: number;
}

/** A place or kind of service. Minutes after midnight; an end at or before the start is the next day. */
export interface Pitch { readonly id: string; readonly name: string; readonly start: number; readonly end: number; readonly createdAt: number }

export interface Outcome {
  readonly left: Milli;
  /** Minute of the day it ran out; null when it lasted. */
  readonly soldAt: number | null;
  readonly kept: boolean;
  /** Kept only: the day the oldest of it was made. Carrying it over again does not make it newer. */
  readonly from: string | null;
}

export interface Line {
  readonly itemId: string;
  readonly name: string;
  readonly unit: Unit;
  readonly have: Milli;
  /** The owner typed `have`, so it no longer follows the last service. */
  readonly counted: boolean;
  /** The day the oldest of `have` was made; null when it did not come from an earlier service. */
  readonly haveFrom: string | null;
  readonly suggested: Milli;
  readonly make: Milli;
  /** The owner set `make`, so it no longer follows the suggestion. */
  readonly custom: boolean;
  readonly done: boolean;
  readonly out: Outcome | null;
}

/** One service: a plan while `closedAt` is null, a record afterwards. Names are copied, so it stays readable. */
export interface Day {
  readonly id: string;
  /** Local date, YYYY-MM-DD. */
  readonly date: string;
  readonly pitchId: string;
  readonly pitchName: string;
  readonly start: number;
  readonly end: number;
  readonly expected: number;
  readonly actual: number | null;
  readonly closedAt: number | null;
  readonly lines: readonly Line[];
}

export interface Truck { readonly items: readonly Item[]; readonly pitches: readonly Pitch[]; readonly days: readonly Day[] }
