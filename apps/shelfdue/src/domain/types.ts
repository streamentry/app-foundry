import type { Day } from './dates.ts';

/** A stretch of shelving the walk passes in one go: a cooler, an aisle, the counter. */
export interface Section {
  readonly id: string;
  readonly name: string;
  /** Position on the walk through the shop; lower comes first. */
  readonly order: number;
  readonly retired: boolean;
  readonly createdAt: number;
}

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly sectionId: string;
  /** Days before its date when a batch is first due a markdown. */
  readonly leadDays: number;
  /** Shelf price of one unit in minor units, or null when the shop does not record prices. */
  readonly priceMinor: number | null;
  readonly retired: boolean;
  readonly createdAt: number;
}

/** Units of one product that share one date. */
export interface Batch {
  readonly id: string;
  readonly productId: string;
  /** The date on the pack: the last day it may be on sale. */
  readonly date: Day;
  /** Units put on the shelf. */
  readonly qty: number;
  /** Shelf price of one unit when the batch was logged. */
  readonly priceMinor: number | null;
  readonly addedAt: number;
  readonly addedDay: Day;
}

/** The two markdown steps before a batch reaches its date. */
export type Step = 'first' | 'final';
/**
 * markdown: the price was cut by `pct`, with `left` units counted on the shelf.
 * keep: the step was looked at and the price left alone, with `left` units counted.
 * sold: the last unit went; the batch is closed with nothing lost.
 * pull: `left` units were taken off sale and written off; the batch is closed.
 */
export type ActionKind = 'markdown' | 'keep' | 'sold' | 'pull';

export interface Action {
  readonly id: string;
  readonly batchId: string;
  readonly kind: ActionKind;
  readonly day: Day;
  readonly at: number;
  readonly left: number;
  /** Per cent off the shelf price. 0 unless a markdown. */
  readonly pct: number;
  /** The step a markdown or keep answers. Null for sold and pull. */
  readonly step: Step | null;
}

export interface Shop {
  readonly sections: readonly Section[];
  readonly products: readonly Product[];
  readonly batches: readonly Batch[];
  /** In the order they happened. */
  readonly actions: readonly Action[];
}
