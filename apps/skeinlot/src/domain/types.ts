/** Amounts are whole tenths of a skein, so 35 means 3.5 skeins. */
export type Tenths = number;

/** The shades a yarn can be drawn in. A picture of the yarn, not a status. */
export const SHADES = [
  'cream',
  'oat',
  'sun',
  'rust',
  'rose',
  'plum',
  'sky',
  'denim',
  'moss',
  'pine',
  'smoke',
  'coal',
] as const;
export type Shade = (typeof SHADES)[number];

export type Yarn = {
  id: string;
  /** Maker and line, as on the label. */
  name: string;
  colour: string;
  /** Metres in one full skein, when known. */
  metresPerSkein: number | null;
  /** Grams in one full skein, when known. */
  gramsPerSkein: number | null;
  /** Where it is kept: a bin, shelf or bag. */
  place: string;
  note: string;
  /** How it is drawn. Null for undyed or not chosen. */
  shade: Shade | null;
  createdAt: number;
};

export type Lot = {
  id: string;
  yarnId: string;
  /** Dye lot as printed. Empty means the label is gone and the lot is unknown. */
  dyeLot: string;
  /** Still on the shelf, held or not. Yarn knitted up is no longer here. */
  onHand: Tenths;
  createdAt: number;
};

export type ProjectStatus = 'planned' | 'making' | 'done' | 'dropped';

export type Project = {
  id: string;
  name: string;
  status: ProjectStatus;
  /** Last day (YYYY-MM-DD) the project or its yarn changed. */
  touchedOn: string;
  createdAt: number;
};

export type Need = {
  id: string;
  projectId: string;
  yarnId: string;
  /** What the pattern asks for in total. */
  amount: Tenths;
  /** False when mixing lots is fine, as for stripes or scrap projects. */
  oneLot: boolean;
  /** Already knitted into the project. */
  used: Tenths;
  /**
   * The lot it has been knitted from so far. Null before the first row, and again once a second lot has gone in or the
   * lot was removed after the project ended.
   */
  lotUsedId: string | null;
};

/** Skeins of one lot set aside for one need. */
export type Hold = {
  id: string;
  needId: string;
  lotId: string;
  amount: Tenths;
};

export type Stash = {
  yarns: readonly Yarn[];
  lots: readonly Lot[];
  projects: readonly Project[];
  needs: readonly Need[];
  holds: readonly Hold[];
};

export const EMPTY_STASH: Stash = { yarns: [], lots: [], projects: [], needs: [], holds: [] };
