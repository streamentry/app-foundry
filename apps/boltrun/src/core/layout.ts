/**
 * Lays rectangular pieces on a roll. `x` runs across the roll from its left edge, `y` along it from the cut end, all in
 * grains. The pattern is a grid of motifs: `repeatH` apart across, `repeatV` apart along, every second column half a
 * repeat lower on a half-drop cloth. A repeat line lies half a repeat above each motif, and one of them is the cut end.
 *
 * It tries a fixed number of cutting orders and keeps the shortest result. That is a rule of thumb, not a proof: a
 * shorter layout may exist. The same job always gives the same layout.
 */
export type Cloth = {
  readonly width: number;
  readonly repeatV: number;
  readonly repeatH: number;
  /** From the left edge to the middle of a motif. Null: a motif sits on the middle of the roll. */
  readonly motifX: number | null;
  readonly halfDrop: boolean;
  readonly oneWay: boolean;
  readonly mayRailroad: boolean;
};
/** A piece as it is cut: `w` across the furniture, `l` from its top to its bottom, seam allowances included. */
export type Cut = {
  readonly id: string;
  readonly w: number;
  readonly l: number;
  readonly qty: number;
  readonly centre: boolean;
  readonly match: boolean;
  readonly mayTurn: boolean;
};
/** Up the roll: the top of every piece points to the cut end. Railroaded: it points to the edge of the roll. */
export type Run = 'up' | 'railroad';
export type Hold = 'centre' | 'line' | 'set' | 'free';
export type Spot = {
  readonly cutId: string;
  readonly copy: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly turned: boolean;
  /** What decided where it lies. */
  readonly hold: Hold;
};
export type Why = 'wide' | 'centre' | 'line';
export type Laid =
  | { readonly ok: true; readonly spots: readonly Spot[]; readonly length: number }
  | {
      readonly ok: false;
      readonly stuck: readonly { readonly cutId: string; readonly why: Why }[];
    };

/** `at` plus any number of steps of `every`. Zero steps: anywhere. */
type Beat = { readonly at: number; readonly every: number };
const ANYWHERE: Beat = { at: 0, every: 0 };

const mod = (a: number, m: number): number => ((a % m) + m) % m;
const next = (from: number, { at, every }: Beat): number =>
  every === 0 ? from : from + mod(at - from, every);

type Pattern = {
  readonly V: number;
  readonly H: number;
  readonly motif: number;
  /** How much lower the pattern lies in the column that this point across the roll belongs to. */
  readonly fall: (x: number) => number;
};
function patternOf(cloth: Cloth): Pattern {
  const { repeatV: V, repeatH: H } = cloth;
  const motif = cloth.motifX ?? cloth.width / 2;
  const drops = cloth.halfDrop && V > 0 && H > 0;
  const fall = (x: number): number =>
    drops && mod(Math.floor((x - motif + H / 2) / H), 2) === 1 ? V / 2 : 0;
  return { V, H, motif, fall };
}

type Way = { readonly turned: boolean; readonly w: number; readonly h: number };
function waysOf(cloth: Cloth, cut: Cut, run: Run): Way[] {
  const way = (turned: boolean): Way =>
    turned ? { turned, w: cut.l, h: cut.w } : { turned, w: cut.w, h: cut.l };
  const first = run === 'railroad';
  const both = cut.mayTurn && cloth.mayRailroad && !cloth.oneWay;
  return both ? [way(first), way(!first)] : [way(first)];
}

/** Where the left edge may be, going by the pattern across the roll. */
function acrossBeat({ H, motif }: Pattern, cut: Cut, way: Way): Beat {
  if (H === 0) return ANYWHERE;
  if (cut.centre) return { at: motif - way.w / 2, every: H };
  return way.turned ? { at: motif - H / 2, every: H } : ANYWHERE;
}
/** Where the upper edge may be, once the left edge is at `x`. */
function alongBeat(pattern: Pattern, cut: Cut, way: Way, x: number): Beat {
  const { V, fall } = pattern;
  if (V === 0) return ANYWHERE;
  const down = fall(x + way.w / 2);
  if (cut.centre) return { at: V / 2 + down - way.h / 2, every: V };
  return way.turned ? ANYWHERE : { at: down, every: V };
}

/** The first copy of a matched set decides which part of the pattern all of them show. */
function followAcross({ H }: Pattern, first: Spot): Beat {
  return H === 0 ? ANYWHERE : { at: first.x, every: H };
}
function followAlong({ V, H, fall }: Pattern, first: Spot, x: number): Beat {
  if (V === 0) return ANYWHERE;
  const middle = first.w / 2;
  const shift = H === 0 ? 0 : fall(x + middle) - fall(first.x + middle);
  return { at: first.y + shift, every: V };
}

/** The topmost free place for a box whose left edge is at `x`. `placed` is sorted by `y`. */
function drop(placed: readonly Spot[], x: number, w: number, h: number, beat: Beat): number {
  let y = next(0, beat);
  for (const p of placed) {
    if (p.x >= x + w || p.x + p.w <= x) continue;
    if (p.y >= y + h) break;
    if (p.y + p.h > y) y = next(p.y + p.h, beat);
  }
  return y;
}

type One = { readonly cut: Cut; readonly copy: number; readonly ways: readonly Way[] };
/**
 * How to choose among the free places for a piece. `slack` is how much later than the earliest end a place may end and
 * still be taken, if it lies further to the left: that keeps the cloth beside a piece in one part. `alone` is what a place
 * that touches neither a neighbor nor an edge of the roll counts for. `noise` blurs the ends.
 */
type Taste = { readonly slack: number; readonly alone: number; readonly noise: number };
/** Work is counted and not timed, so that a slow phone finds the same layout as a fast one. */
type Meter = { spent: number; seed: number };
const BUDGET = 1_000_000;

function chance(meter: Meter): number {
  meter.seed = (Math.imul(meter.seed, 1103515245) + 12345) & 0x7fffffff;
  return (meter.seed >>> 8) / 0x800000;
}

function leftEdges(
  cloth: Cloth,
  pattern: Pattern,
  placed: readonly Spot[],
  w: number,
  beat: Beat,
): number[] {
  const last = cloth.width - w;
  if (last < 0) return [];
  const edges = new Set<number>();
  if (beat.every > 0) {
    for (let x = next(0, beat); x <= last; x += beat.every) edges.add(x);
  } else {
    edges.add(0).add(last);
    for (const p of placed) edges.add(p.x + p.w).add(p.x - w);
    // On a half drop, one step to the side can put a piece in a column that starts sooner.
    if (cloth.halfDrop && pattern.H > 0 && pattern.V > 0) {
      const start: Beat = { at: pattern.motif - pattern.H / 2 - w / 2, every: pattern.H };
      for (let x = next(0, start); x <= last; x += pattern.H) edges.add(x);
    }
  }
  return [...edges].filter((x) => x >= 0 && x <= last).sort((a, b) => a - b);
}

const holdOf = (pattern: Pattern, { cut }: One, way: Way, first: Spot | undefined): Hold => {
  if (cut.centre && (pattern.V > 0 || pattern.H > 0)) return 'centre';
  if (first && (pattern.V > 0 || pattern.H > 0)) return 'set';
  return (way.turned ? pattern.H : pattern.V) > 0 ? 'line' : 'free';
};

const touches = (cloth: Cloth, placed: readonly Spot[], left: number, right: number): boolean =>
  left === 0 || right === cloth.width || placed.some((p) => p.x + p.w === left || p.x === right);

type Place = { readonly x: number; readonly y: number; readonly end: number; readonly way: Way };
/** Of the places that end early enough, the one furthest to the left; of two on one edge, the earlier. */
function choose(places: readonly Place[], slack: number): Place | undefined {
  const soonest = places.reduce((least, p) => Math.min(least, p.end), Infinity);
  return places
    .filter((p) => p.end <= soonest + slack)
    .reduce<Place | undefined>(
      (best, p) => (!best || p.x < best.x || (p.x === best.x && p.end < best.end) ? p : best),
      undefined,
    );
}

function layInOrder(
  cloth: Cloth,
  pattern: Pattern,
  order: readonly One[],
  taste: Taste,
  meter: Meter,
): Spot[] {
  const placed: Spot[] = [];
  const firsts = new Map<string, Spot>();
  for (const one of order) {
    const { cut, copy } = one;
    const first = cut.match ? firsts.get(cut.id) : undefined;
    const places: Place[] = [];
    for (const way of one.ways) {
      if (first && first.turned !== way.turned) continue;
      const across = first ? followAcross(pattern, first) : acrossBeat(pattern, cut, way);
      for (const x of leftEdges(cloth, pattern, placed, way.w, across)) {
        const along = first ? followAlong(pattern, first, x) : alongBeat(pattern, cut, way, x);
        const y = drop(placed, x, way.w, way.h, along);
        const blur = taste.noise > 0 ? Math.floor(chance(meter) * taste.noise) : 0;
        const alone = taste.alone > 0 && !touches(cloth, placed, x, x + way.w) ? taste.alone : 0;
        places.push({ x, y, end: y + way.h + alone + blur, way });
        meter.spent += placed.length + 4;
      }
    }
    const place = choose(places, taste.slack);
    if (!place) throw new Error(`no place for ${cut.id}`);
    const { x, y, way } = place;
    const { w, h, turned } = way;
    const hold = holdOf(pattern, one, way, first);
    const spot: Spot = { cutId: cut.id, copy, x, y, w, h, turned, hold };
    const at = placed.findIndex((p) => p.y > y);
    placed.splice(at < 0 ? placed.length : at, 0, spot);
    if (!first) firsts.set(cut.id, spot);
  }
  return placed;
}

const BY: readonly ((a: One, b: One) => number)[] = [
  (a, b) => b.cut.l - a.cut.l || b.cut.w - a.cut.w,
  (a, b) => b.cut.w - a.cut.w || b.cut.l - a.cut.l,
  (a, b) => b.cut.w * b.cut.l - a.cut.w * a.cut.l,
  (a, b) => Number(b.cut.centre) - Number(a.cut.centre) || b.cut.l - a.cut.l || b.cut.w - a.cut.w,
  () => 0,
];

/** Large pieces first, but not strictly: `loose` says how far a piece may move up or down the order. */
function shuffled(ones: readonly One[], loose: number, meter: Meter): One[] {
  return ones
    .map((one) => ({
      one,
      size: (one.cut.l + one.cut.w * 0.3) * (1 + (chance(meter) - 0.5) * loose),
    }))
    .sort((a, b) => b.size - a.size)
    .map(({ one }) => one);
}

type Result = { readonly spots: readonly Spot[]; readonly length: number; readonly weight: number };
const shorter = (a: Result, b: Result | null): boolean =>
  !b || a.length < b.length || (a.length === b.length && a.weight < b.weight);
const NOISES = [0, 0.1, 0.25, 0.5];
const MOST_TRIES = 240;

/** Sorted orders first, each with every taste; then shuffled and blurred ones for as long as the budget lasts. */
function search(cloth: Cloth, pattern: Pattern, ones: readonly One[]): Result {
  const meter: Meter = { spent: 0, seed: 0x2f6e2b1 };
  const tallest = ones.reduce((most, o) => Math.max(most, o.cut.l), 0);
  const step = pattern.V > 0 ? pattern.V : tallest / 4;
  const slacks = [0, step / 2, step, 2 * step];
  let best: Result | null = null;
  const consider = (order: readonly One[], taste: Taste): void => {
    const spots = layInOrder(cloth, pattern, order, taste, meter);
    const length = spots.reduce((most, s) => Math.max(most, s.y + s.h), 0);
    // Of two layouts of one length, the one that sits closer to the cut end leaves the larger remnant.
    const weight = spots.reduce((sum, s) => sum + s.y + s.h, 0);
    const result = { spots, length, weight };
    if (shorter(result, best)) best = result;
  };
  const sorted = BY.map((by) => [...ones].sort(by));
  for (const slack of slacks)
    for (const order of sorted)
      if (best === null || meter.spent < BUDGET) consider(order, { slack, alone: 0, noise: 0 });
  for (let n = 0; ones.length > 1 && n < MOST_TRIES && meter.spent < BUDGET; n += 1) {
    const order = shuffled(ones, n % 3, meter);
    const noise = Math.ceil(tallest * (NOISES[(n >> 1) % NOISES.length] as number));
    const taste =
      n % 2 === 0
        ? { slack: 0, alone: Math.ceil(step * 0.6), noise }
        : { slack: slacks[(n >> 1) % slacks.length] as number, alone: 0, noise };
    consider(order, taste);
  }
  return best ?? { spots: [], length: 0, weight: 0 };
}

/** Why a piece has no place on this roll at all, or null when it has one. */
function trouble(cloth: Cloth, pattern: Pattern, cut: Cut, ways: readonly Way[]): Why | null {
  if (ways.length > 0) return null;
  const fits = Math.min(cut.w, cut.l) <= cloth.width && cloth.width > 0;
  if (!fits) return 'wide';
  return cut.centre && pattern.H > 0 ? 'centre' : 'line';
}

export function lay(cloth: Cloth, cuts: readonly Cut[], run: Run): Laid {
  const pattern = patternOf(cloth);
  const stuck: { cutId: string; why: Why }[] = [];
  const ones: One[] = [];
  for (const cut of cuts) {
    const all = waysOf(cloth, cut, run);
    const wide = all.every((way) => way.w > cloth.width);
    const ways = all.filter(
      (way) => leftEdges(cloth, pattern, [], way.w, acrossBeat(pattern, cut, way)).length > 0,
    );
    const why = wide ? 'wide' : trouble(cloth, pattern, cut, ways);
    if (why) stuck.push({ cutId: cut.id, why });
    else for (let copy = 1; copy <= cut.qty; copy += 1) ones.push({ cut, copy, ways });
  }
  if (stuck.length > 0) return { ok: false, stuck };

  const free = search(cloth, pattern, ones);
  // Leave to turn a piece must never cost cloth, so the same job is also laid without it.
  const base = run === 'railroad';
  const fixed = ones.map((o) => ({ ...o, ways: o.ways.filter((way) => way.turned === base) }));
  const loose = ones.some((o) => o.ways.length > 1) && fixed.every((o) => o.ways.length > 0);
  const kept = loose ? search(cloth, pattern, fixed) : free;
  const { spots, length } = shorter(free, kept) ? free : kept;
  return { ok: true, spots, length };
}
