import type { DateKey } from './dates.ts';
import { monthStartKey, yearMonth } from './dates.ts';
import { quarterEnd, shiftQuarter } from './quarters.ts';
import { quarterTotals } from './totals.ts';
import { amountsOf } from './tax.ts';
import type { Category, Entry, EntryKind } from './types.ts';

export interface CategoryTotal {
  readonly categoryId: string;
  readonly name: string;
  readonly kind: EntryKind;
  readonly netMinor: number;
  readonly count: number;
}

export const UNCATEGORISED = 'Uncategorised';

/** Active entries in the quarter starting on `start`, grouped by kind and category. Income first, then the larger net first. */
export function categoryTotals(entries: readonly Entry[], categories: readonly Category[], start: DateKey): readonly CategoryTotal[] {
  const end = quarterEnd(start);
  const names = new Map(categories.map((c) => [c.id, c.name] as const));
  const groups = new Map<string, CategoryTotal>();
  for (const e of entries) {
    if (e.status !== 'active' || e.date < start || e.date > end) continue;
    const name = names.get(e.categoryId);
    const categoryId = name === undefined ? '' : e.categoryId;
    const key = `${e.kind}|${categoryId}`;
    const prev = groups.get(key);
    groups.set(key, {
      categoryId,
      name: name ?? UNCATEGORISED,
      kind: e.kind,
      netMinor: (prev?.netMinor ?? 0) + amountsOf(e).netMinor,
      count: (prev?.count ?? 0) + 1,
    });
  }
  return [...groups.values()].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'income' ? -1 : 1;
    if (a.netMinor !== b.netMinor) return b.netMinor - a.netMinor;
    return a.name.localeCompare(b.name);
  });
}

export interface YearCell {
  readonly start: DateKey;
  /** Q1 to Q4, counted from the fiscal start month. */
  readonly label: string;
  readonly profitMinor: number;
  readonly activeCount: number;
}

/** The four quarters of the fiscal year that holds `start`, with profit before tax and the active count for each. */
export function yearCells(entries: readonly Entry[], start: DateKey, fiscalStartMonth: number): readonly YearCell[] {
  const { year, month } = yearMonth(start);
  const fiscalYear = month >= fiscalStartMonth ? year : year - 1;
  const first = monthStartKey(fiscalYear, fiscalStartMonth);
  return [0, 1, 2, 3].map((i) => {
    const quarter = shiftQuarter(first, i);
    const totals = quarterTotals(entries, quarter);
    return { start: quarter, label: `Q${i + 1}`, profitMinor: totals.profitBeforeTaxMinor, activeCount: totals.activeCount };
  });
}
