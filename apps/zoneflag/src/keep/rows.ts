import { EMPTY_YARD } from '../yard/change.ts';
import { checkYard } from '../yard/check.ts';
import type { Yard } from '../yard/types.ts';

/** One row for each thing in the yard, so that a tap on the lawn writes one small row and not the whole yard. */
export type Row = { readonly kind: string; readonly id: string; readonly body: string };
export type RowKey = Omit<Row, 'body'>;
const LISTS = ['views', 'stations', 'heads', 'parts', 'repairs'] as const;
const SEASON: RowKey = { kind: 'season', id: 'all' };

/** What has to be written and deleted to get from one yard to the next. Things that did not change are the same object. */
export function changes(
  before: Yard,
  after: Yard,
): { readonly put: readonly Row[]; readonly drop: readonly RowKey[] } {
  const put: Row[] = [];
  const drop: RowKey[] = [];
  for (const kind of LISTS) {
    if (before[kind] === after[kind]) continue;
    const old = new Map(before[kind].map((one) => [one.id, one] as const));
    for (const one of after[kind]) {
      if (old.get(one.id) !== one) put.push({ kind, id: one.id, body: JSON.stringify(one) });
      old.delete(one.id);
    }
    for (const id of old.keys()) drop.push({ kind, id });
  }
  if (before.season !== after.season) put.push({ ...SEASON, body: JSON.stringify(after.season) });
  return { put, drop };
}

/** The yard in the rows, or null when a row is damaged, unknown or points nowhere. */
export function yardOf(rows: readonly Row[]): Yard | null {
  try {
    const known = rows.every(
      (r) => r.kind === SEASON.kind || LISTS.some((kind) => kind === r.kind),
    );
    if (!known) return null;
    const list = (kind: string): unknown[] =>
      rows.filter((r) => r.kind === kind).map((r): unknown => JSON.parse(r.body));
    const stations = list('stations') as readonly { readonly no?: unknown }[];
    const [season = EMPTY_YARD.season] = list(SEASON.kind);
    return checkYard({
      views: list('views'),
      // Rows keep the order in which stations were added; the yard has them by number.
      stations: [...stations].sort((a, b) => Number(a?.no) - Number(b?.no)),
      heads: list('heads'),
      parts: list('parts'),
      repairs: list('repairs'),
      season,
    });
  } catch {
    return null;
  }
}
