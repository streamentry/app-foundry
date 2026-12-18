import type { Category, Entry, EntryKind, TaxMode, TaxRate } from './types.ts';

/** Starting values for a new entry, copied from the last entry of the same kind. Never the amount, description, note or date. */
export interface EntryDefaults {
  readonly categoryId: string | null;
  readonly taxBps: number;
  readonly taxMode: TaxMode;
  readonly method: string;
}

/** Defaults for a new entry of `kind`, from the newest active entry of that kind (latest date, then highest number). Null when there is none. */
export function entryDefaults(entries: readonly Entry[], kind: EntryKind, rates: readonly TaxRate[], categories: readonly Category[]): EntryDefaults | null {
  const sources = entries.filter((e) => e.status !== 'void' && e.kind === kind);
  if (sources.length === 0) return null;
  const newest = sources.reduce((best, e) => (e.date > best.date || (e.date === best.date && e.number > best.number) ? e : best));
  const categoryId = categories.some((c) => c.id === newest.categoryId) ? newest.categoryId : null;
  const knownRate = newest.taxBps === 0 || rates.some((r) => r.bps === newest.taxBps);
  return {
    categoryId,
    taxBps: knownRate ? newest.taxBps : 0,
    taxMode: knownRate ? newest.taxMode : 'includes',
    method: newest.method,
  };
}
