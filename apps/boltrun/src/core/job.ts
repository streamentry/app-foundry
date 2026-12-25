import type { Day } from './days.ts';
import { METRE, orderStep, roundUp, YARD, type Ruler } from './grain.ts';
import { lay, type Cloth, type Cut, type Run, type Spot, type Why } from './layout.ts';
import type { Currency } from './money.ts';
import { cutWelt, type Welt, type WeltCut } from './welt.ts';

export const PARTS = ['seat', 'back', 'arm', 'cushion', 'band', 'wing', 'other'] as const;
export type Part = (typeof PARTS)[number];
/** One line of the worksheet. Sizes are finished sizes: seam allowance is added when it is cut. */
export type Piece = Cut & {
  readonly name: string;
  readonly part: Part;
  /** Straight from a preset; nobody has said that it was measured. */
  readonly typical: boolean;
};
export type Price = {
  readonly minor: number;
  readonly per: 'yard' | 'metre';
  readonly currency: Currency;
};
export type Fabric = Cloth & { readonly name: string; readonly price: Price | null };
export type SavedFabric = {
  readonly id: string;
  readonly savedAt: number;
  readonly fabric: Fabric;
};

export const STAGES = ['draft', 'quoted', 'ordered', 'cut'] as const;
export type Stage = (typeof STAGES)[number];
export type Job = {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly ruler: Ruler;
  readonly fabric: Fabric;
  readonly pieces: readonly Piece[];
  readonly welt: Welt;
  readonly seam: number;
  /** Whole percent on top. */
  readonly waste: number;
  /** One repeat more, because nobody knows where in the pattern the roll was cut. */
  readonly spareRepeat: boolean;
  readonly run: Run;
  readonly stage: Stage;
  readonly stageOn: Day;
  readonly touchedOn: Day;
  /** What was ordered, from the moment it was marked as ordered. */
  readonly ordered: number | null;
  /** Has been cut once. It counts as a finished job one time, however often it is moved back. */
  readonly finished: boolean;
  readonly madeAt: number;
};
export type Book = { readonly jobs: readonly Job[]; readonly fabrics: readonly SavedFabric[] };
export const EMPTY_BOOK: Book = Object.freeze({
  jobs: Object.freeze([]),
  fabrics: Object.freeze([]),
});

export type NumberedSpot = Spot & { readonly number: number };
export type Estimate =
  | {
      readonly ok: true;
      readonly run: Run;
      readonly cuts: readonly Cut[];
      readonly spots: readonly NumberedSpot[];
      /** Where the last piece ends. */
      readonly end: number;
      readonly welt: WeltCut;
      readonly spare: number;
      readonly needed: number;
      readonly order: number;
      readonly freePercent: number;
      readonly cost: number | null;
    }
  | {
      readonly ok: false;
      readonly run: Run;
      readonly stuck: readonly { readonly cutId: string; readonly why: Why }[];
    };
export type GoodEstimate = Extract<Estimate, { ok: true }>;

const cutOf = ({ id, w, l, qty, centre, match, mayTurn }: Piece, seam: number): Cut => ({
  id,
  w: w + 2 * seam,
  l: l + 2 * seam,
  qty,
  centre,
  match,
  mayTurn,
});

export function estimate(job: Job, run: Run): Estimate {
  const { fabric, welt, waste } = job;
  const cuts = job.pieces.map((p) => cutOf(p, job.seam));
  const laid = lay(fabric, cuts, run);
  if (!laid.ok) return { ok: false, run, stuck: laid.stuck };
  const strips = cutWelt(fabric.width, laid.spots, laid.length, welt);
  const used = laid.length + strips.extra;
  // A piece that may lie anywhere along the roll does not care where in the pattern the roll was cut.
  const tied = laid.spots.some((s) => s.hold === 'centre' || !s.turned);
  const spare = job.spareRepeat && tied ? fabric.repeatV : 0;
  const needed = Math.ceil(((used + spare) * (100 + waste)) / 100);
  const order = roundUp(needed, orderStep(job.ruler));
  const area =
    laid.spots.reduce((sum, s) => sum + s.w * s.h, 0) +
    strips.patches.flatMap((p) => p.strips).reduce((sum, s) => sum + s * welt.strip, 0);
  const { price } = fabric;
  return {
    ok: true,
    run,
    cuts,
    spots: [...laid.spots]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((s, i) => ({ ...s, number: i + 1 })),
    end: laid.length,
    welt: strips,
    spare,
    needed,
    order,
    freePercent: order === 0 ? 0 : Math.round(100 * (1 - area / (fabric.width * order))),
    cost: price && Math.round((price.minor * order) / (price.per === 'yard' ? YARD : METRE)),
  };
}

export type Comparison = {
  readonly chosen: Estimate;
  /** The other way round, when the fabric allows it. */
  readonly other: Estimate | null;
  /** How much shorter the order would be the other way round; 0 when it would not be. */
  readonly saves: number;
};
const known = new WeakMap<Job, Comparison>();
/** Worked out once for a job as it is; a changed job is another object. */
export function compare(job: Job): Comparison {
  const before = known.get(job);
  if (before) return before;
  const may = job.fabric.mayRailroad;
  const run: Run = may ? job.run : 'up';
  const chosen = estimate(job, run);
  const other = may ? estimate(job, run === 'up' ? 'railroad' : 'up') : null;
  const saves = chosen.ok && other?.ok ? Math.max(0, chosen.order - other.order) : 0;
  const result = { chosen, other, saves };
  known.set(job, result);
  return result;
}

export const typicalCount = (job: Job): number => job.pieces.filter((p) => p.typical).length;
export const copies = (job: Job): number => job.pieces.reduce((n, p) => n + p.qty, 0);

/** How much the job now needs beyond what was ordered. */
export function orderedShort(job: Job): number {
  const { chosen } = compare(job);
  if (job.ordered === null || !chosen.ok || chosen.needed <= job.ordered) return 0;
  return roundUp(chosen.needed - job.ordered, orderStep(job.ruler));
}

/** Null when there is no such step: nothing to order yet, or it is there already. */
export function moveTo(
  job: Job,
  stage: Stage,
  today: Day,
): { job: Job; completed: boolean } | null {
  if (stage === job.stage) return null;
  const { chosen } = compare(job);
  if (stage !== 'draft' && !(chosen.ok && chosen.order > 0)) return null;
  const bought = stage === 'ordered' || stage === 'cut';
  const ordered = bought && chosen.ok ? (job.ordered ?? chosen.order) : null;
  const completed = stage === 'cut' && !job.finished;
  return {
    job: {
      ...job,
      stage,
      stageOn: today,
      touchedOn: today,
      ordered,
      finished: job.finished || completed,
    },
    completed,
  };
}
