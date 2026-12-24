/** Weights are whole grams and lengths whole centimetres, so sums never drift. */

export type WeightUnit = 'kg' | 'lb';
export type LengthUnit = 'm' | 'ft';
export type OutletKind = 'market' | 'box' | 'restaurant' | 'donated' | 'culled';
export const OUTLET_KINDS: readonly OutletKind[] = [
  'market',
  'box',
  'restaurant',
  'donated',
  'culled',
];

interface Listed {
  readonly id: string;
  readonly name: string;
  /** Still in the records but no longer offered for new entries. */
  readonly retired: boolean;
  readonly createdAt: number;
}

export interface Bed extends Listed {
  readonly lengthCm: number;
}
export interface Crop extends Listed {
  /** Three capitals or digits, written on the crate as the start of the lot code. */
  readonly code: string;
}
export interface Container extends Listed {
  readonly tareG: number;
}
export interface Outlet extends Listed {
  readonly kind: OutletKind;
}

/** One weighing at the table. */
export interface Pick {
  readonly id: string;
  readonly cropId: string;
  readonly bedId: string;
  /** Harvest day, local, YYYY-MM-DD. With the crop it names the lot. */
  readonly day: string;
  readonly at: number;
  /** What the scale showed. */
  readonly grossG: number;
  readonly containerId: string | null;
  readonly count: number;
  /** Weight of one container when this was weighed; later changes to the container leave it alone. */
  readonly tareG: number;
  /** Length of the bed when this was weighed. Missing on crates saved before lengths were recorded. */
  readonly bedCm?: number;
}

/** Part of a lot going somewhere. */
export interface Dispatch {
  readonly id: string;
  readonly cropId: string;
  /** Harvest day of the lot, not the day it was sent. */
  readonly day: string;
  readonly outletId: string;
  readonly grams: number;
  readonly at: number;
  /** What kind of destination it was then. Missing on entries saved before kinds were recorded. */
  readonly kind?: OutletKind;
}

export interface Farm {
  readonly beds: readonly Bed[];
  readonly crops: readonly Crop[];
  readonly containers: readonly Container[];
  readonly outlets: readonly Outlet[];
  readonly picks: readonly Pick[];
  readonly dispatches: readonly Dispatch[];
}

export interface Units {
  readonly weight: WeightUnit;
  readonly length: LengthUnit;
}
