import { personKey } from './programme.ts';
import { buildTimeline, verdict, type Row, type Timeline } from './timeline.ts';
import { isAct, type Act, type House, type Recital } from './types.ts';

export type CheckKind =
  'twice' | 'straight' | 'accompanist' | 'soon' | 'target' | 'length' | 'interval' | 'levels';
export type Severity = 'fix' | 'look' | 'hint';
export type Check = {
  readonly kind: CheckKind;
  readonly severity: Severity;
  /** Where to jump to. Null: the programme as a whole. */
  readonly itemId: string | null;
  readonly otherId?: string;
  readonly name?: string;
  readonly minutes?: number;
};

const SEVERITY: Readonly<Record<CheckKind, Severity>> = {
  twice: 'fix',
  straight: 'fix',
  target: 'fix',
  accompanist: 'look',
  soon: 'look',
  length: 'look',
  interval: 'look',
  levels: 'hint',
};
const RANK: Readonly<Record<Severity, number>> = { fix: 0, look: 1, hint: 2 };

type Appearance = {
  readonly row: Row;
  readonly index: number;
  readonly name: string;
  readonly performs: boolean;
};

function appearances(timeline: Timeline): Map<string, Appearance[]> {
  const people = new Map<string, Appearance[]>();
  const note = (name: string, row: Row, index: number, performs: boolean): void => {
    const key = personKey(name);
    if (key === '') return;
    const known = people.get(key);
    // Twice in one act is a finding of its own; here the first role stands for the act.
    if (known?.at(-1)?.index === index) return;
    if (known) known.push({ row, index, name, performs });
    else people.set(key, [{ row, index, name, performs }]);
  };
  timeline.rows.forEach((row, index) => {
    if (!isAct(row.item)) return;
    for (const name of row.item.performers) note(name, row, index, true);
    note(row.item.accompanist, row, index, false);
  });
  return people;
}

/** People who are needed again too early. Somebody who stays at the piano for two acts is not. */
export function clashes(timeline: Timeline, house: House): Check[] {
  const found: Check[] = [];
  for (const list of appearances(timeline).values()) {
    for (let i = 1; i < list.length; i += 1) {
      const [last, next] = [list[i - 1], list[i]];
      if (!last || !next || (!last.performs && !next.performs)) continue;
      const free = next.row.at - last.row.end;
      const straight = next.index === last.index + 1;
      if (!straight && free >= house.rules.rest * 60) continue;
      const both = last.performs && next.performs;
      const kind = both ? (straight ? 'straight' : 'soon') : 'accompanist';
      found.push({
        kind,
        severity: SEVERITY[kind],
        itemId: next.row.item.id,
        otherId: last.row.item.id,
        name: next.name.trim(),
        minutes: Math.floor(free / 60),
      });
    }
  }
  return found;
}

function twiceIn(act: Act): string | null {
  const keys = [...act.performers, act.accompanist].map(personKey).filter((k) => k !== '');
  const at = keys.findIndex((k, i) => keys.indexOf(k) !== i);
  return at < 0 ? null : (keys[at] ?? null);
}

export function runChecks(recital: Recital, house: House): readonly Check[] {
  const timeline = buildTimeline(recital.items, house);
  const found: Check[] = clashes(timeline, house);
  const add = (kind: CheckKind, itemId: string | null, more: Partial<Check> = {}): void => {
    found.push({ kind, severity: SEVERITY[kind], itemId, ...more });
  };
  let highest = 0;
  let descends: string | null = null;
  for (const { item } of timeline.rows) {
    if (!isAct(item)) continue;
    const key = twiceIn(item);
    if (key !== null) {
      const typed = item.performers.find((n) => personKey(n) === key) ?? item.accompanist;
      add('twice', item.id, { name: typed.trim() });
    }
    if (item.seconds === null) add('length', item.id);
    if (item.level !== null) {
      if (item.level < highest) descends ??= item.id;
      highest = Math.max(highest, item.level);
    }
  }
  const { over } = verdict(recital, timeline);
  if (over !== null && over > 0) add('target', null, { minutes: over });
  const { items } = recital;
  const [firstAct, lastAct] = [items.findIndex(isAct), items.findLastIndex(isAct)];
  const rested = items.some((i, at) => i.kind === 'interval' && at > firstAct && at < lastAct);
  if (!rested && timeline.seconds > house.rules.intervalAfter * 60)
    add('interval', null, { minutes: house.rules.intervalAfter });
  if (descends !== null) add('levels', descends);

  const place = new Map(recital.items.map((i, at) => [i.id, at]));
  const placeOf = (c: Check): number => (c.itemId === null ? -1 : (place.get(c.itemId) ?? 0));
  return found.sort((a, b) => RANK[a.severity] - RANK[b.severity] || placeOf(a) - placeOf(b));
}
