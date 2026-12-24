import { costPerSaleable, figures, isSaleable, perUnit, shareOf } from './figures.ts';
import { nameKey } from './names.ts';
import { newestFirst } from './order.ts';
import { said, unsaid, type Said, type Test } from './types.ts';

export const itemKey = nameKey;

/** `closed` is never empty and starts with the newest test, which also gives the name. */
export type Item = {
  readonly key: string;
  readonly name: string;
  readonly closed: readonly Test[];
};
export type Book = { readonly open: readonly Test[]; readonly items: readonly Item[] };

function groupBy(tests: readonly Test[], keyOf: (t: Test) => string): Map<string, Test[]> {
  const groups = new Map<string, Test[]>();
  for (const t of tests) {
    const key = keyOf(t);
    const group = groups.get(key);
    if (group) group.push(t);
    else groups.set(key, [t]);
  }
  return groups;
}

export function bookOf(tests: readonly Test[]): Book {
  const open = newestFirst(tests.filter((t) => t.status === 'open')).sort((a, b) =>
    a.touchedOn === b.touchedOn ? 0 : a.touchedOn < b.touchedOn ? 1 : -1,
  );
  const closed = newestFirst(tests.filter((t) => t.status === 'closed'));
  const items = [...groupBy(closed, (t) => itemKey(t.item))].map(([key, group]) => ({
    key,
    name: group[0]?.item.trim() ?? '',
    closed: group,
  }));
  return { open, items: items.sort((a, b) => a.name.localeCompare(b.name)) };
}

export type HistoryRow = {
  readonly test: Test;
  readonly yield: Said<number>;
  /** Per saleable kg or lb, in the unit of the newest test. */
  readonly cost: Said<number>;
  /** Against the test before it. Yield in tenths of a point; cost null when it cannot be compared. */
  readonly change: { readonly yield: number; readonly cost: number | null } | null;
};
export type SupplierRow = {
  readonly name: string;
  readonly tests: number;
  readonly yield: Said<number>;
  readonly cost: Said<number>;
};
export type History = {
  readonly rows: readonly HistoryRow[];
  readonly suppliers: readonly SupplierRow[];
  /** By yield. Null when there is nothing to choose between. */
  readonly best: Test | null;
  readonly worst: Test | null;
};

const sameMoney = (a: Test, b: Test): boolean =>
  a.money.symbol.trim() === b.money.symbol.trim() && a.money.decimals === b.money.decimals;

function supplierRow(group: readonly Test[], newest: Test): SupplierRow {
  const sum = (of: (t: Test) => number): number => group.reduce((s, t) => s + of(t), 0);
  const saleable = sum((t) => t.lines.filter(isSaleable).reduce((s, l) => s + l.grams, 0));
  const oneMoney = group.every((t) => sameMoney(t, newest));
  return {
    name: group[0]?.supplier.trim() ?? '',
    tests: group.length,
    yield: said(
      shareOf(
        saleable,
        sum((t) => t.grams),
      ),
    ),
    cost: !oneMoney
      ? unsaid('other-money')
      : saleable === 0
        ? unsaid('no-cuts')
        : said(
            perUnit(
              sum((t) => t.cost),
              saleable,
              newest.unit,
            ),
          ),
  };
}

/** Closed tests of one item, newest first, each against the one before it. */
export function historyOf(tests: readonly Test[]): History {
  const closed = newestFirst(tests.filter((t) => t.status === 'closed'));
  const newest = closed[0];
  if (!newest) return { rows: [], suppliers: [], best: null, worst: null };
  const bare = closed.map((test) => ({
    test,
    yield: figures(test).yield,
    cost: sameMoney(test, newest) ? costPerSaleable(test, newest.unit) : unsaid('other-money'),
  }));
  const rows = bare.map((row, i): HistoryRow => {
    const before = bare[i + 1];
    if (!before || !row.yield.ok || !before.yield.ok) return { ...row, change: null };
    const cost = row.cost.ok && before.cost.ok ? row.cost.value - before.cost.value : null;
    return { ...row, change: { yield: row.yield.value - before.yield.value, cost } };
  });
  const yields = bare.flatMap((r) => (r.yield.ok ? [{ test: r.test, value: r.yield.value }] : []));
  const top = Math.max(...yields.map((y) => y.value));
  const low = Math.min(...yields.map((y) => y.value));
  const pick = (value: number): Test | null =>
    top > low ? (yields.find((y) => y.value === value)?.test ?? null) : null;
  const suppliers = [...groupBy(closed, (t) => nameKey(t.supplier)).values()].map((g) =>
    supplierRow(g, newest),
  );
  const rank = (s: SupplierRow): number => (s.yield.ok ? s.yield.value : -1);
  return {
    rows,
    suppliers: suppliers.sort((a, b) => rank(b) - rank(a) || a.name.localeCompare(b.name)),
    best: pick(top),
    worst: pick(low),
  };
}
