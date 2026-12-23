import type { Dim, UnitId } from './units.ts';

/** One purchasable case: `count` inner packs of `size` units (6 × 5 lb). */
export interface Pack { readonly count: number; readonly size: number; readonly unit: UnitId }

/** What a supplier charged before the current price. */
export interface PastPrice { readonly priceMinor: number; readonly pack: Pack; readonly yieldPct: number; readonly at: number }

export interface QuoteInput {
  readonly supplier: string;
  /** Case price in whole minor units (cents). */
  readonly priceMinor: number;
  readonly pack: Pack;
  /** Share of the case that ends up usable after trim, 1 to 100. */
  readonly yieldPct: number;
}

export interface Quote extends QuoteInput {
  readonly id: string;
  /** When the owner last confirmed this price. */
  readonly at: number;
  /** Earlier prices, newest first. */
  readonly history: readonly PastPrice[];
}

export interface Serving { readonly size: number; readonly unit: UnitId }

export interface ItemInput {
  readonly name: string;
  readonly dim: Dim;
  /** The unit prices are compared in. */
  readonly basis: UnitId;
  /** Usable amount needed for the next order, in `basis`; null when not ordering. */
  readonly need: number | null;
  readonly serving: Serving | null;
}

export interface Item extends ItemInput {
  readonly id: string;
  readonly quotes: readonly Quote[];
  readonly createdAt: number;
}

export interface Book { readonly items: readonly Item[] }
