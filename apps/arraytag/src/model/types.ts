/** A calendar day where the phone is: "2026-12-25". */
export type Day = string;

export type SwapReason = 'fault' | 'damage' | 'claim' | 'upgrade' | 'other';
/** A module that was replaced. The chain of swaps ends in the serial that is on the roof now. */
export type Swap = {
  readonly day: Day;
  readonly old: string;
  readonly fresh: string;
  readonly reason: SwapReason;
  readonly note: string;
};

/** One place on a roof face. No serial is the empty text. `off` means that no module belongs here. */
export type Spot = {
  readonly off: boolean;
  readonly serial: string;
  readonly note: string;
  /** Somebody looked at an odd serial and said that it is right. */
  readonly okay: boolean;
  readonly swaps: readonly Swap[];
};

export type Pattern = 'rows' | 'snake' | 'columns';
/** How the installer walks: the pattern, and which way across and along the slope. */
export type Way = { readonly pattern: Pattern; readonly right: boolean; readonly down: boolean };
export type Place = { readonly row: number; readonly col: number };
/** A fill run. The next place is worked out from this and the face, never stored. */
export type Run = { readonly from: Place; readonly way: Way; readonly skipped: readonly Place[] };

export type Face = {
  readonly id: string;
  readonly name: string;
  readonly rows: number;
  readonly cols: number;
  readonly lay: 'portrait' | 'landscape';
  /** Row by row, `rows * cols` of them. */
  readonly spots: readonly Spot[];
  readonly run: Run | null;
};

/** A string of modules. The order of `path` is the position number, so positions have no gaps. */
export type Strand = {
  readonly id: string;
  readonly label: string;
  /** Picks tone and shape. */
  readonly look: number;
  readonly planned: number | null;
  readonly path: readonly string[];
};

export type GearKind = 'inverter' | 'optimizer' | 'battery' | 'other';
export type Gear = {
  readonly id: string;
  readonly kind: GearKind;
  readonly make: string;
  readonly model: string;
  readonly serial: string;
};

export type Job = {
  readonly id: string;
  readonly name: string;
  readonly ref: string;
  readonly day: Day;
  readonly note: string;
  readonly faces: readonly Face[];
  readonly strands: readonly Strand[];
  readonly gear: readonly Gear[];
  readonly madeAt: number;
  readonly changedAt: number;
  /** When a copy was last handed over. */
  readonly sentAt: number | null;
  readonly sample: boolean;
};

export const MOST = {
  rows: 20,
  cols: 30,
  faces: 12,
  strands: 26,
  gear: 60,
  name: 80,
  label: 6,
  note: 1000,
  serial: 40,
  swaps: 50,
} as const;
export const SHORTEST_SERIAL = 4;
