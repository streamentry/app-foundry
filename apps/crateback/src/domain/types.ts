import type { Day } from './days.ts';

/** A kind of returnable container: milk crate, bread tray, keg, pallet. */
export type CrateType = {
  readonly id: string;
  readonly name: string;
  /** Reference value of one container in minor units. Used for "value held"; never a charge. */
  readonly depositMinor: number | null;
  /** How many the business owns, if it wants a yard count. */
  readonly owned: number | null;
  readonly retired: boolean;
  readonly createdAt: number;
};

export type Customer = {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly retired: boolean;
  readonly createdAt: number;
};

/** One crate type on one stop. Lines are never deleted; a mistake is voided. */
export type Entry = {
  readonly id: string;
  readonly stopId: string;
  readonly customerId: string;
  readonly typeId: string;
  readonly day: Day;
  readonly at: number;
  readonly out: number;
  readonly back: number;
  readonly lost: number;
  readonly note: string;
  readonly voidedAt: number | null;
};

export type Book = {
  readonly types: readonly CrateType[];
  readonly customers: readonly Customer[];
  readonly entries: readonly Entry[];
};

export type StopLine = {
  readonly id: string;
  readonly typeId: string;
  readonly out: number;
  readonly back: number;
  readonly lost: number;
};

/** What the driver records at one door. */
export type StopInput = {
  readonly stopId: string;
  readonly customerId: string;
  readonly day: Day;
  readonly at: number;
  readonly note: string;
  readonly lines: readonly StopLine[];
};

export type Stop = StopInput & { readonly voidedAt: number | null };

export const MAX_COUNT = 9999;
export const MAX_NAME = 60;
export const MAX_NOTE = 200;
