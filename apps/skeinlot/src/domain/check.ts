import { isDay } from './days.ts';
import { isAmount, isOpen } from './stash.ts';
import {
  SHADES,
  type Hold,
  type Lot,
  type Need,
  type Project,
  type ProjectStatus,
  type Stash,
  type Yarn,
} from './types.ts';

/** Why a stash is refused. */
export type Flaw =
  'shape' | 'too-many' | 'text' | 'amount' | 'duplicate' | 'orphan' | 'over-held' | 'mixed-up';

export type Checked = { ok: true; stash: Stash } | { ok: false; why: Flaw };

export const LIMITS = {
  yarns: 5_000,
  lots: 20_000,
  projects: 5_000,
  needs: 20_000,
  holds: 20_000,
  id: 64,
  name: 120,
  label: 60,
  note: 500,
  /** Metres or grams in one skein. */
  measure: 100_000,
} as const;

class Refusal extends Error {
  readonly why: Flaw;
  constructor(why: Flaw) {
    super(why);
    this.why = why;
  }
}
function insist(condition: boolean, why: Flaw): asserts condition {
  if (!condition) throw new Refusal(why);
}

type Raw = Record<string, unknown>;

function record(v: unknown): Raw {
  insist(typeof v === 'object' && v !== null && !Array.isArray(v), 'shape');
  return v as Raw;
}
function list<T extends { id: string }>(v: unknown, most: number, read: (row: Raw) => T): T[] {
  insist(Array.isArray(v), 'shape');
  insist(v.length <= most, 'too-many');
  const rows = v.map((row) => read(record(row)));
  insist(new Set(rows.map((r) => r.id)).size === rows.length, 'duplicate');
  return rows;
}
function text(v: unknown, most: number, blank = true): string {
  insist(typeof v === 'string', 'shape');
  insist(v.length <= most && (blank || v.trim() !== ''), 'text');
  return v;
}
const id = (v: unknown): string => text(v, LIMITS.id, false);
function moment(v: unknown): number {
  insist(typeof v === 'number' && Number.isSafeInteger(v) && v >= 0, 'shape');
  return v;
}
function amount(v: unknown, least = 0): number {
  insist(isAmount(v) && v >= least, 'amount');
  return v;
}
function measure(v: unknown): number | null {
  if (v === null) return null;
  insist(typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= LIMITS.measure, 'amount');
  return v;
}

const STATUSES: readonly ProjectStatus[] = ['planned', 'making', 'done', 'dropped'];

function yarn(r: Raw): Yarn {
  const shade = r.shade === null ? null : SHADES.find((s) => s === r.shade);
  insist(shade !== undefined, 'shape');
  return {
    id: id(r.id),
    name: text(r.name, LIMITS.name, false),
    colour: text(r.colour, LIMITS.name),
    metresPerSkein: measure(r.metresPerSkein),
    gramsPerSkein: measure(r.gramsPerSkein),
    place: text(r.place, LIMITS.name),
    note: text(r.note, LIMITS.note),
    shade,
    createdAt: moment(r.createdAt),
  };
}
const lot = (r: Raw): Lot => ({
  id: id(r.id),
  yarnId: id(r.yarnId),
  dyeLot: text(r.dyeLot, LIMITS.label),
  onHand: amount(r.onHand),
  createdAt: moment(r.createdAt),
});
function project(r: Raw): Project {
  const status = STATUSES.find((s) => s === r.status);
  insist(status !== undefined && isDay(r.touchedOn), 'shape');
  return {
    id: id(r.id),
    name: text(r.name, LIMITS.name, false),
    status,
    touchedOn: r.touchedOn,
    createdAt: moment(r.createdAt),
  };
}
function wantedYarn(r: Raw): Need {
  insist(typeof r.oneLot === 'boolean', 'shape');
  return {
    id: id(r.id),
    projectId: id(r.projectId),
    yarnId: id(r.yarnId),
    amount: amount(r.amount, 1),
    oneLot: r.oneLot,
    used: amount(r.used),
    lotUsedId: r.lotUsedId === null ? null : id(r.lotUsedId),
  };
}
const held = (r: Raw): Hold => ({
  id: id(r.id),
  needId: id(r.needId),
  lotId: id(r.lotId),
  amount: amount(r.amount, 1),
});

const byId = <T extends { id: string }>(rows: readonly T[]): ReadonlyMap<string, T> =>
  new Map(rows.map((r) => [r.id, r]));

/** Everything one row says about another must be true. */
function checkLinks(s: Stash): void {
  const yarns = byId(s.yarns);
  const lots = byId(s.lots);
  const projects = byId(s.projects);
  const needs = byId(s.needs);

  const labels = new Set<string>();
  for (const l of s.lots) {
    insist(yarns.has(l.yarnId), 'orphan');
    const label = l.dyeLot.trim().toLowerCase();
    if (label === '') continue;
    const key = JSON.stringify([l.yarnId, label]);
    insist(!labels.has(key), 'duplicate');
    labels.add(key);
  }
  const wanted = new Set<string>();
  for (const n of s.needs) {
    insist(projects.has(n.projectId) && yarns.has(n.yarnId), 'orphan');
    const pair = JSON.stringify([n.projectId, n.yarnId]);
    insist(!wanted.has(pair), 'duplicate');
    wanted.add(pair);
    if (n.lotUsedId === null) continue;
    const from = lots.get(n.lotUsedId);
    insist(from !== undefined, 'orphan');
    insist(from.yarnId === n.yarnId && n.used > 0, 'mixed-up');
  }
  const heldOn = new Map<string, number>();
  const lotOfNeed = new Map<string, string>();
  const pairs = new Set<string>();
  for (const h of s.holds) {
    const forNeed = needs.get(h.needId);
    const from = lots.get(h.lotId);
    insist(forNeed !== undefined && from !== undefined, 'orphan');
    const owner = projects.get(forNeed.projectId);
    insist(owner !== undefined, 'orphan');
    insist(from.yarnId === forNeed.yarnId && isOpen(owner), 'mixed-up');
    const pair = JSON.stringify([h.needId, h.lotId]);
    insist(!pairs.has(pair), 'duplicate');
    pairs.add(pair);
    if (forNeed.oneLot) {
      // Begun in a lot nobody knows any more, so no lot can be said to match it.
      insist(forNeed.used === 0 || forNeed.lotUsedId !== null, 'mixed-up');
      const only = forNeed.lotUsedId ?? lotOfNeed.get(forNeed.id) ?? h.lotId;
      insist(only === h.lotId, 'mixed-up');
      lotOfNeed.set(forNeed.id, h.lotId);
    }
    const sum = (heldOn.get(h.lotId) ?? 0) + h.amount;
    insist(sum <= from.onHand, 'over-held');
    heldOn.set(h.lotId, sum);
  }
}

/** Reads a whole stash from data nobody vouches for. It is right in every part, or it is refused. */
export function checkStash(v: unknown): Checked {
  try {
    const r = record(v);
    const stash: Stash = {
      yarns: list(r.yarns, LIMITS.yarns, yarn),
      lots: list(r.lots, LIMITS.lots, lot),
      projects: list(r.projects, LIMITS.projects, project),
      needs: list(r.needs, LIMITS.needs, wantedYarn),
      holds: list(r.holds, LIMITS.holds, held),
    };
    checkLinks(stash);
    return { ok: true, stash };
  } catch (e) {
    if (e instanceof Refusal) return { ok: false, why: e.why };
    throw e;
  }
}
