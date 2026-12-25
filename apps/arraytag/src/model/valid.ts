import { inside, moduleAt } from './board.ts';
import { isDay } from './days.ts';
import { sizeFits } from './job.ts';
import { readLabel } from './label.ts';
import {
  MOST,
  type Face,
  type Gear,
  type GearKind,
  type Job,
  type Pattern,
  type Place,
  type Run,
  type Spot,
  type Strand,
  type Swap,
  type SwapReason,
} from './types.ts';

/** Why a stored or imported job is not used: broken fields, a bad serial, a broken history, a dead link, something twice. */
export type Flaw = 'shape' | 'serial' | 'history' | 'link' | 'repeat';
export type JobRead = { ok: true; job: Job } | { ok: false; why: Flaw };

export const PATTERNS: readonly Pattern[] = ['rows', 'snake', 'columns'];
export const GEAR_KINDS: readonly GearKind[] = ['inverter', 'optimizer', 'battery', 'other'];
export const REASONS: readonly SwapReason[] = ['fault', 'damage', 'claim', 'upgrade', 'other'];

class Bad extends Error {
  readonly why: Flaw;
  constructor(why: Flaw) {
    super(why);
    this.why = why;
  }
}
function need(fine: boolean, why: Flaw = 'shape'): asserts fine {
  if (!fine) throw new Bad(why);
}

type Raw = Readonly<Record<string, unknown>>;
function raw(v: unknown): Raw {
  need(typeof v === 'object' && v !== null && !Array.isArray(v));
  return v as Raw;
}
function text(v: unknown, most: number, filled = false): string {
  need(typeof v === 'string' && v.length <= most && !(filled && v.trim() === ''));
  return v;
}
function flag(v: unknown): boolean {
  need(typeof v === 'boolean');
  return v;
}
function whole(v: unknown, most: number, least = 0): number {
  need(typeof v === 'number' && Number.isInteger(v) && v >= least && v <= most);
  return v;
}
/** The end of the year 9999. Beyond it a calendar gives no day, and the reminders would trip over it. */
const LAST_MOMENT = 253_402_300_799_999;
export const isMoment = (v: unknown): v is number =>
  typeof v === 'number' && v >= 0 && v <= LAST_MOMENT;
function moment(v: unknown): number {
  need(isMoment(v));
  return v;
}
function day(v: unknown): string {
  need(isDay(v));
  return v;
}
function oneOf<T extends string>(v: unknown, known: readonly T[]): T {
  const found = known.find((k) => k === v);
  need(found !== undefined);
  return found;
}
function list<T>(v: unknown, most: number, read: (item: unknown) => T): T[] {
  need(Array.isArray(v) && v.length <= most);
  return v.map(read);
}
const once = (keys: readonly string[]): void => need(new Set(keys).size === keys.length, 'repeat');
const ident = (v: unknown): string => {
  const id = text(v, 64, true);
  need(!id.includes('/'));
  return id;
};

function serial(v: unknown): string {
  need(typeof v === 'string', 'serial');
  const read = readLabel(v);
  need(read.ok && read.serial === v, 'serial');
  return v;
}

function swap(v: unknown): Swap {
  const r = raw(v);
  return {
    day: day(r.day),
    old: serial(r.old),
    fresh: serial(r.fresh),
    reason: oneOf(r.reason, REASONS),
    note: text(r.note, MOST.note),
  };
}

function spot(v: unknown): Spot {
  const r = raw(v);
  const read: Spot = {
    off: flag(r.off),
    serial: r.serial === '' ? '' : serial(r.serial),
    note: text(r.note, MOST.note),
    okay: flag(r.okay),
    swaps: list(r.swaps, MOST.swaps, swap),
  };
  if (read.off)
    need(read.serial === '' && read.swaps.length === 0 && read.note === '' && !read.okay);
  read.swaps.forEach((s, i) =>
    need(s.fresh === (read.swaps[i + 1]?.old ?? read.serial), 'history'),
  );
  return read;
}

const place = (v: unknown): Place => {
  const r = raw(v);
  return { row: whole(r.row, MOST.rows - 1), col: whole(r.col, MOST.cols - 1) };
};
function run(v: unknown): Run | null {
  if (v === null) return null;
  const r = raw(v);
  const w = raw(r.way);
  const way = { pattern: oneOf(w.pattern, PATTERNS), right: flag(w.right), down: flag(w.down) };
  return { from: place(r.from), way, skipped: list(r.skipped, MOST.rows * MOST.cols, place) };
}

function face(v: unknown): Face {
  const r = raw(v);
  const size = { rows: whole(r.rows, MOST.rows, 1), cols: whole(r.cols, MOST.cols, 1) };
  need(sizeFits(size));
  const spots = list(r.spots, size.rows * size.cols, spot);
  need(spots.length === size.rows * size.cols);
  const walked = run(r.run);
  if (walked !== null) need([walked.from, ...walked.skipped].every((p) => inside(size, p)));
  const lay = oneOf(r.lay, ['portrait', 'landscape'] as const);
  return { id: ident(r.id), name: text(r.name, MOST.name, true), ...size, lay, spots, run: walked };
}

function strand(v: unknown): Strand {
  const r = raw(v);
  return {
    id: ident(r.id),
    label: text(r.label, MOST.label, true),
    look: whole(r.look, 999),
    planned: r.planned === null ? null : whole(r.planned, MOST.rows * MOST.cols, 1),
    path: list(r.path, MOST.faces * MOST.rows * MOST.cols, (k) => text(k, 80, true)),
  };
}

function gear(v: unknown): Gear {
  const r = raw(v);
  return {
    id: ident(r.id),
    kind: oneOf(r.kind, GEAR_KINDS),
    make: text(r.make, MOST.name),
    model: text(r.model, MOST.name),
    serial: text(r.serial, MOST.name),
  };
}

function job(v: unknown): Job {
  const r = raw(v);
  const read: Job = {
    id: ident(r.id),
    name: text(r.name, MOST.name, true),
    ref: text(r.ref, MOST.name),
    day: day(r.day),
    note: text(r.note, MOST.note),
    faces: list(r.faces, MOST.faces, face),
    strands: list(r.strands, MOST.strands, strand),
    gear: list(r.gear, MOST.gear, gear),
    madeAt: moment(r.madeAt),
    changedAt: moment(r.changedAt),
    sentAt: r.sentAt === null ? null : moment(r.sentAt),
    sample: flag(r.sample),
  };
  const fold = (s: string): string => s.trim().toLowerCase();
  once(read.faces.map((f) => f.id));
  once(read.faces.map((f) => fold(f.name)));
  once(read.strands.map((s) => s.id));
  once(read.strands.map((s) => fold(s.label)));
  once(read.gear.map((g) => g.id));
  const wired = read.strands.flatMap((s) => s.path);
  for (const key of wired) need(moduleAt(read, key)?.key === key, 'link');
  once(wired);
  return read;
}

/** Checks a job from storage or a file as a whole. Fields the app does not know are left out. */
export function readJob(v: unknown): JobRead {
  try {
    return { ok: true, job: job(v) };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, why: e.why };
    throw e;
  }
}
