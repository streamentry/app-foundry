/**
 * The gate for everything that comes from storage or from a file. A job or fabric is rebuilt field by field: what is not
 * known is left behind, and one wrong value refuses the whole of it. Nothing is repaired or guessed.
 */
import { isDay } from './days.ts';
import { CM, INCH, METRE, RULERS } from './grain.ts';
import {
  PARTS,
  STAGES,
  type Fabric,
  type Job,
  type Piece,
  type Price,
  type SavedFabric,
} from './job.ts';
import { isCurrency, MOST_MINOR } from './money.ts';
import type { Welt } from './welt.ts';

export const LIMITS = {
  jobs: 300,
  fabrics: 200,
  pieces: 60,
  /** Pieces to cut in one job, copies counted. */
  copies: 150,
  name: 60,
  note: 500,
  side: 10 * METRE,
  leastWidth: 30 * CM,
  width: 5 * METRE,
  repeat: 3 * METRE,
  leastRepeat: (3 * INCH) / 8,
  seam: 10 * CM,
  waste: 50,
  welt: 500 * METRE,
  leastStrip: (3 * INCH) / 8,
  strip: 20 * CM,
} as const;

type Fields = Readonly<Record<string, unknown>>;
const fields = (v: unknown): Fields | null =>
  typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Fields) : null;
const whole = (v: unknown, least: number, most: number): v is number =>
  Number.isSafeInteger(v) && Number(v) >= least && Number(v) <= most;
/** Lengths are even, so that the middle of everything is a whole grain as well. */
const length = (v: unknown, least: number, most: number): v is number =>
  whole(v, least, most) && v % 2 === 0;
const flag = (v: unknown): v is boolean => typeof v === 'boolean';
const title = (v: unknown): v is string =>
  typeof v === 'string' && v.trim() !== '' && v.length <= LIMITS.name;
const key = (v: unknown): v is string => typeof v === 'string' && v !== '' && v.length <= 64;
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T =>
  (list as readonly unknown[]).includes(v);

function readPiece(v: unknown): Piece | null {
  const f = fields(v);
  if (!f) return null;
  const { id, name, part, w, l, qty, centre, match, mayTurn, typical } = f;
  if (!key(id) || !title(name) || !oneOf(PARTS, part)) return null;
  if (!length(w, 2, LIMITS.side) || !length(l, 2, LIMITS.side) || !whole(qty, 1, 99)) return null;
  if (!flag(centre) || !flag(match) || !flag(mayTurn) || !flag(typical)) return null;
  return { id, name, part, w, l, qty, centre, match, mayTurn, typical };
}

function readPriceTag(v: unknown): Price | null | undefined {
  if (v === null) return null;
  const { minor, per, currency } = fields(v) ?? {};
  if (!whole(minor, 0, MOST_MINOR) || !isCurrency(currency)) return undefined;
  return per === 'yard' || per === 'metre' ? { minor, per, currency } : undefined;
}

const repeat = (v: unknown): v is number => v === 0 || length(v, LIMITS.leastRepeat, LIMITS.repeat);
export function readFabric(v: unknown): Fabric | null {
  const f = fields(v);
  if (!f) return null;
  const { name, width, repeatV, repeatH, motifX, halfDrop, oneWay, mayRailroad } = f;
  if (typeof name !== 'string' || name.length > LIMITS.name) return null;
  if (!length(width, LIMITS.leastWidth, LIMITS.width) || !repeat(repeatV) || !repeat(repeatH))
    return null;
  if (motifX !== null && !length(motifX, 0, width)) return null;
  if (!flag(halfDrop) || !flag(oneWay) || !flag(mayRailroad)) return null;
  if (halfDrop && (repeatV === 0 || repeatH === 0)) return null;
  const price = readPriceTag(f.price);
  if (price === undefined) return null;
  return { name, width, repeatV, repeatH, motifX, halfDrop, oneWay, mayRailroad, price };
}

function readWelt(v: unknown): Welt | null {
  const { length: total, strip, bias } = fields(v) ?? {};
  if (!length(total, 0, LIMITS.welt) || !length(strip, LIMITS.leastStrip, LIMITS.strip))
    return null;
  return flag(bias) ? { length: total, strip, bias } : null;
}

export const distinct = (list: readonly { readonly id: string }[]): boolean =>
  new Set(list.map((x) => x.id)).size === list.length;

export function readJob(v: unknown): Job | null {
  const f = fields(v);
  if (!f || !Array.isArray(f.pieces) || f.pieces.length > LIMITS.pieces) return null;
  const { id, name, note, ruler, seam, waste, spareRepeat, run, stage, stageOn, touchedOn } = f;
  const { ordered, finished, madeAt } = f;
  if (!key(id) || !title(name) || typeof note !== 'string' || note.length > LIMITS.note)
    return null;
  if (!oneOf(RULERS, ruler) || !length(seam, 0, LIMITS.seam) || !whole(waste, 0, LIMITS.waste))
    return null;
  if (!flag(spareRepeat) || (run !== 'up' && run !== 'railroad')) return null;
  if (!oneOf(STAGES, stage) || !isDay(stageOn) || !isDay(touchedOn)) return null;
  if (!flag(finished) || !whole(madeAt, 0, Number.MAX_SAFE_INTEGER)) return null;
  const bought = stage === 'ordered' || stage === 'cut';
  if (bought ? !whole(ordered, 1, 1000 * LIMITS.welt) : ordered !== null) return null;
  if (stage === 'cut' && !finished) return null;
  const fabric = readFabric(f.fabric);
  const welt = readWelt(f.welt);
  const pieces = f.pieces.map(readPiece).filter((p) => p !== null);
  if (!fabric || !welt || pieces.length < f.pieces.length || !distinct(pieces)) return null;
  if (pieces.reduce((n, p) => n + p.qty, 0) > LIMITS.copies) return null;
  return {
    id,
    name,
    note,
    ruler,
    fabric,
    pieces,
    welt,
    seam,
    waste,
    spareRepeat,
    run,
    stage,
    stageOn,
    touchedOn,
    ordered: bought ? Number(ordered) : null,
    finished,
    madeAt,
  };
}

export function readSaved(v: unknown): SavedFabric | null {
  const { id, savedAt, fabric } = fields(v) ?? {};
  const read = readFabric(fabric);
  if (!key(id) || !whole(savedAt, 0, Number.MAX_SAFE_INTEGER) || !read || !title(read.name))
    return null;
  return { id, savedAt, fabric: read };
}
