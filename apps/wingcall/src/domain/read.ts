import { isDay } from './days.ts';
import { GELS, RULE_RANGE } from './house.ts';
import {
  BREAK_KINDS,
  LIMITS,
  NEEDS,
  type Book,
  type House,
  type Item,
  type Mark,
  type PlanRow,
  type Recital,
  type Rules,
  type Run,
} from './types.ts';

/** Why something that was read cannot be used. */
export type Flaw = 'shape' | 'range' | 'duplicate' | 'reference' | 'too-many';
export type Read<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly why: Flaw };

class Refused extends Error {
  readonly why: Flaw;
  constructor(why: Flaw) {
    super(why);
    this.why = why;
  }
}
const refuse = (why: Flaw): never => {
  throw new Refused(why);
};
/** Runs a reader and turns its refusal into an answer. Anything else that goes wrong is a mistake of ours. */
function reading<T>(work: () => T): Read<T> {
  try {
    return { ok: true, value: work() };
  } catch (e) {
    if (e instanceof Refused) return { ok: false, why: e.why };
    throw e;
  }
}

type Fields = Record<string, unknown>;
/** An object with exactly these fields. One field too many is refused: nobody knows what it would mean. */
function fields(v: unknown, names: readonly string[]): Fields {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return refuse('shape');
  const keys = Object.keys(v);
  if (keys.length !== names.length || names.some((n) => !Object.hasOwn(v, n)))
    return refuse('shape');
  return v as Fields;
}
const list = (v: unknown, most: number): readonly unknown[] => {
  if (!Array.isArray(v)) return refuse('shape');
  return v.length > most ? refuse('too-many') : v;
};
function text(v: unknown, most: number): string {
  if (typeof v !== 'string' || /\p{Cc}/u.test(v)) return refuse('shape');
  return v.length > most ? refuse('range') : v;
}
const id = (v: unknown): string => {
  const s = text(v, 80);
  return s === '' ? refuse('shape') : s;
};
function whole(v: unknown, low: number, high: number): number {
  if (typeof v !== 'number') return refuse('shape');
  return Number.isInteger(v) && v >= low && v <= high ? v : refuse('range');
}
const orNull = <T>(v: unknown, read: (v: unknown) => T): T | null => (v === null ? null : read(v));
const yesNo = (v: unknown): boolean => (typeof v === 'boolean' ? v : refuse('shape'));
const oneOf = <T extends string>(v: unknown, all: readonly T[]): T =>
  all.find((x) => x === v) ?? refuse('shape');
const distinct = (all: readonly string[]): void => {
  if (new Set(all).size !== all.length) refuse('duplicate');
};
/** Up to the year 2100. */
const moment = (v: unknown): number => whole(v, 0, 4_102_444_800_000);

const ACT = [
  'kind',
  'id',
  'performers',
  'accompanist',
  'piece',
  'composer',
  'seconds',
  'setupId',
  'needs',
  'level',
  'change',
  'pinned',
];

function item(v: unknown, setups: ReadonlySet<string>): Item {
  if (typeof v !== 'object' || v === null) return refuse('shape');
  if ((v as Fields).kind !== 'act') {
    const f = fields(v, ['kind', 'id', 'title', 'seconds']);
    return {
      kind: oneOf(f.kind, BREAK_KINDS),
      id: id(f.id),
      title: text(f.title, LIMITS.title),
      seconds: whole(f.seconds, 0, LIMITS.breakSeconds),
    };
  }
  const f = fields(v, ACT);
  const needs = list(f.needs, NEEDS.length).map((n) => oneOf(n, NEEDS));
  distinct(needs);
  const setupId = id(f.setupId);
  if (!setups.has(setupId)) refuse('reference');
  return {
    kind: 'act',
    id: id(f.id),
    performers: list(f.performers, LIMITS.performers).map((n) => text(n, LIMITS.name)),
    accompanist: text(f.accompanist, LIMITS.name),
    piece: text(f.piece, LIMITS.title),
    composer: text(f.composer, LIMITS.title),
    seconds: orNull(f.seconds, (s) => whole(s, 1, LIMITS.actSeconds)),
    setupId,
    needs,
    level: orNull(f.level, (l) => whole(l, 1, 12)),
    change: orNull(f.change, (s) => whole(s, 0, LIMITS.changeSeconds)),
    pinned: yesNo(f.pinned),
  };
}

function marks(v: unknown, items: readonly Item[]): readonly Mark[] {
  let latest = 0;
  return list(v, LIMITS.items).map((m, i, all): Mark => {
    const f = fields(m, ['itemId', 'from', 'to']);
    // The n-th mark belongs to the n-th item.
    if (items[i]?.id !== f.itemId) refuse('reference');
    const from = orNull(f.from, moment);
    const to = orNull(f.to, moment);
    if (from === null && to !== null) refuse('range');
    if (from !== null && to === null && i < all.length - 1) refuse('range');
    if ((from ?? latest) < latest || (to ?? from ?? latest) < (from ?? latest)) refuse('range');
    latest = to ?? from ?? latest;
    return { itemId: id(f.itemId), from, to };
  });
}

function run(v: unknown, items: readonly Item[]): Run {
  const f = fields(v, ['zero', 'planned', 'plan', 'rehearsal', 'marks', 'endedAt', 'seen']);
  const known = new Set(items.map((i) => i.id));
  const longest = LIMITS.items * (LIMITS.breakSeconds + LIMITS.changeSeconds);
  const plan = list(f.plan, LIMITS.items).map((p): PlanRow => {
    const row = fields(p, ['itemId', 'at', 'seconds']);
    if (!known.has(id(row.itemId))) refuse('reference');
    return {
      itemId: id(row.itemId),
      at: whole(row.at, 0, longest),
      seconds: whole(row.seconds, 0, LIMITS.breakSeconds),
    };
  });
  distinct(plan.map((p) => p.itemId));
  return {
    zero: moment(f.zero),
    planned: whole(f.planned, 0, longest),
    plan,
    rehearsal: yesNo(f.rehearsal),
    marks: marks(f.marks, items),
    endedAt: orNull(f.endedAt, moment),
    seen: yesNo(f.seen),
  };
}

function recital(v: unknown, setups: ReadonlySet<string>): Recital {
  const f = fields(v, ['id', 'name', 'date', 'start', 'target', 'venue', 'items', 'run', 'sample']);
  const items = list(f.items, LIMITS.items).map((i) => item(i, setups));
  distinct(items.map((i) => i.id));
  return {
    id: id(f.id),
    name: text(f.name, LIMITS.name),
    date: isDay(f.date) ? f.date : refuse('shape'),
    start: whole(f.start, 0, 1439),
    target: orNull(f.target, (t) => whole(t, 0, 1439)),
    venue: text(f.venue, LIMITS.venue),
    items,
    run: orNull(f.run, (r) => run(r, items)),
    sample: yesNo(f.sample),
  };
}

function house(v: unknown): House {
  const f = fields(v, ['setups', 'pairs', 'rules']);
  const setups = list(f.setups, LIMITS.setups).map((s) => {
    const g = fields(s, ['id', 'name', 'gel']);
    return { id: id(g.id), name: id(text(g.name, LIMITS.name)), gel: whole(g.gel, 0, GELS - 1) };
  });
  if (setups.length === 0) refuse('shape');
  distinct(setups.map((s) => s.id));
  const known = new Set(setups.map((s) => s.id));
  const pairs = list(f.pairs, LIMITS.setups * LIMITS.setups).map((p) => {
    const g = fields(p, ['a', 'b', 'seconds']);
    const [a, b] = [id(g.a), id(g.b)];
    if (a === b || !known.has(a) || !known.has(b)) refuse('reference');
    return { a, b, seconds: whole(g.seconds, 0, LIMITS.changeSeconds) };
  });
  distinct(pairs.map((p) => JSON.stringify([p.a, p.b].sort())));
  const names = Object.keys(RULE_RANGE) as (keyof Rules)[];
  const g = fields(f.rules, names);
  const rule = (n: keyof Rules): number => whole(g[n], ...RULE_RANGE[n]);
  return {
    setups,
    pairs,
    rules: {
      walkOn: rule('walkOn'),
      change: rule('change'),
      guess: rule('guess'),
      rest: rule('rest'),
      intervalAfter: rule('intervalAfter'),
      callAhead: rule('callAhead'),
    },
  };
}

const setupIds = (h: House): ReadonlySet<string> => new Set(h.setups.map((s) => s.id));

export const readHouse = (v: unknown): Read<House> => reading(() => house(v));
export const readRecital = (v: unknown, h: House): Read<Recital> =>
  reading(() => recital(v, setupIds(h)));

/** Everything or nothing: one act that is not right refuses the whole book. */
export const readBook = (recitals: unknown, h: unknown): Read<Book> =>
  reading(() => {
    const table = house(h);
    const all = list(recitals, LIMITS.recitals).map((r) => recital(r, setupIds(table)));
    distinct(all.map((r) => r.id));
    return { recitals: all, house: table };
  });
