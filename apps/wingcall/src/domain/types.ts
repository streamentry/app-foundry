/** A calendar day where the phone is, as YYYY-MM-DD. */
export type Day = string;

export const BREAK_KINDS = ['welcome', 'interval', 'awards', 'photo'] as const;
export type BreakKind = (typeof BREAK_KINDS)[number];

export const NEEDS = ['stand', 'footstool', 'turner', 'chairs', 'microphone'] as const;
export type Need = (typeof NEEDS)[number];

export type Act = {
  readonly kind: 'act';
  readonly id: string;
  readonly performers: readonly string[];
  /** Plays along without it being their act. Empty when there is none. */
  readonly accompanist: string;
  readonly piece: string;
  readonly composer: string;
  /** Null: not known yet. The timeline then counts the house's guess. */
  readonly seconds: number | null;
  readonly setupId: string;
  readonly needs: readonly Need[];
  /** A grade or level from 1 to 12, only if the teacher wants to order by it. Never an age. */
  readonly level: number | null;
  /** The change before this act in seconds, when the teacher knows better than the table. */
  readonly change: number | null;
  /** Stays where it is when an order is suggested. */
  readonly pinned: boolean;
};
export type Break = {
  readonly kind: BreakKind;
  readonly id: string;
  readonly title: string;
  readonly seconds: number;
};
export type Item = Act | Break;

/** What stands on the stage for an act. */
export type Setup = { readonly id: string; readonly name: string; readonly gel: number };
export type Pair = { readonly a: string; readonly b: string; readonly seconds: number };
export type Rules = {
  /** Applause, off, on, bow: the gap when nothing has to be moved. Seconds. */
  readonly walkOn: number;
  /** Any two setups that have no time of their own. Seconds. */
  readonly change: number;
  /** What an act without a length is counted at. Seconds. */
  readonly guess: number;
  /** Least time between two appearances of the same person. Minutes. */
  readonly rest: number;
  /** A programme longer than this wants an interval. Minutes. */
  readonly intervalAfter: number;
  /** How early somebody should be in the wings. Minutes. */
  readonly callAhead: number;
};
export type House = {
  readonly setups: readonly Setup[];
  readonly pairs: readonly Pair[];
  readonly rules: Rules;
};

/** `from` null: skipped. `to` null: still going, or never ended before the run was closed. Epoch ms. */
export type Mark = {
  readonly itemId: string;
  readonly from: number | null;
  readonly to: number | null;
};
/** The plan as it was when the run began, so that the report cannot be changed by later edits. */
export type PlanRow = { readonly itemId: string; readonly at: number; readonly seconds: number };
export type Run = {
  /** The moment the programme should have begun. Epoch ms. */
  readonly zero: number;
  readonly planned: number;
  readonly plan: readonly PlanRow[];
  /** Begun far from the date and time of the recital. It is measured from its own first tap. */
  readonly rehearsal: boolean;
  readonly marks: readonly Mark[];
  readonly endedAt: number | null;
  /** The report has been opened. */
  readonly seen: boolean;
};

export type Recital = {
  readonly id: string;
  readonly name: string;
  readonly date: Day;
  /** Minutes after midnight. */
  readonly start: number;
  /** Minutes after midnight; before `start` means after midnight. */
  readonly target: number | null;
  readonly venue: string;
  readonly items: readonly Item[];
  readonly run: Run | null;
  readonly sample: boolean;
};

export type Book = { readonly recitals: readonly Recital[]; readonly house: House };

export const LIMITS = {
  recitals: 60,
  items: 120,
  performers: 40,
  setups: 24,
  name: 60,
  title: 120,
  venue: 120,
  actSeconds: 3600,
  breakSeconds: 7200,
  changeSeconds: 1800,
} as const;

export const isAct = (item: Item): item is Act => item.kind === 'act';
