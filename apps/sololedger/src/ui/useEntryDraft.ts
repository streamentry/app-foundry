import { useCallback, useMemo, useState } from 'react';
import {
  adjustmentDraft, amountToKeypadText, amountsOf, parseMoney, pressKey, trimTrailingPoint, type Amounts, type Category, type Entry, type EntryKind, type KeypadKey, type TaxMode, type TaxRate,
} from '../domain/index.ts';
import type { DecimalSep } from '../domain/index.ts';
import { rateChoices, type RateChoice } from './TaxPicker';

export interface Draft {
  readonly amountText: string;
  readonly kind: EntryKind;
  readonly date: string | null;
  readonly description: string;
  readonly categoryId: string | null;
  readonly rateKey: string;
  readonly taxBps: number;
  readonly taxMode: TaxMode;
  readonly method: string;
  readonly note: string;
}

const DEFAULT_CATEGORY: Readonly<Record<EntryKind, string>> = { income: 'cat-sales', expense: 'cat-supplies' };

function defaultCategory(kind: EntryKind, categories: readonly Category[]): string | null {
  return categories.find((c) => c.id === DEFAULT_CATEGORY[kind])?.id ?? categories[0]?.id ?? null;
}

/** The entry to start from: the stored entry when editing, an adjusting draft when correcting, otherwise a blank one. */
export function startingEntry(records: { entries: readonly Entry[] }, params: { id?: string; adjusts?: string }, today: string): Entry | null {
  if (params.id) return records.entries.find((e) => e.id === params.id) ?? null;
  const original = params.adjusts ? records.entries.find((e) => e.id === params.adjusts) : undefined;
  return original ? adjustmentDraft(original, { id: 'draft', number: 1, date: today }) : null;
}

function initialDraft(base: Entry | null, rates: readonly TaxRate[], categories: readonly Category[], today: string, sep: DecimalSep): Draft {
  if (!base) {
    return { amountText: '', kind: 'expense', date: today, description: '', categoryId: defaultCategory('expense', categories), rateKey: 'none', taxBps: 0, taxMode: 'includes', method: '', note: '' };
  }
  const choice = rateChoices(rates, sep, base.taxBps).find((c) => c.bps === base.taxBps);
  return {
    amountText: amountToKeypadText(base.amountMinor), kind: base.kind, date: base.date, description: base.description, categoryId: base.categoryId,
    rateKey: choice?.key ?? 'none', taxBps: base.taxBps, taxMode: base.taxMode, method: base.method, note: base.note,
  };
}

/** Form state for the entry sheet, with the live net, tax and gross for the typed amount. */
export function useEntryDraft(args: { base: Entry | null; rates: readonly TaxRate[]; categories: readonly Category[]; today: string; sep: DecimalSep }) {
  const { base, rates, categories, today, sep } = args;
  const [draft, setDraft] = useState<Draft>(() => initialDraft(base, rates, categories, today, sep));
  const [touchedCategory, setTouchedCategory] = useState(base !== null);
  const patch = useCallback((next: Partial<Draft>) => setDraft((d) => ({ ...d, ...next })), []);
  const key = useCallback((k: KeypadKey) => setDraft((d) => ({ ...d, amountText: pressKey(d.amountText, k) })), []);
  const setKind = useCallback((kind: EntryKind) => setDraft((d) => ({
    ...d, kind, categoryId: touchedCategory ? d.categoryId : defaultCategory(kind, categories),
  })), [categories, touchedCategory]);
  const setCategory = useCallback((categoryId: string) => { setTouchedCategory(true); patch({ categoryId }); }, [patch]);
  const setRate = useCallback((c: RateChoice) => patch({ rateKey: c.key, taxBps: c.bps }), [patch]);
  const preview = useMemo<{ amountMinor: number; amounts: Amounts } | null>(() => {
    try {
      const amountMinor = parseMoney(trimTrailingPoint(draft.amountText), '.');
      return amountMinor ? { amountMinor, amounts: amountsOf({ amountMinor, taxBps: draft.taxBps, taxMode: draft.taxMode }) } : null;
    } catch {
      return null;
    }
  }, [draft.amountText, draft.taxBps, draft.taxMode]);
  return { draft, patch, key, setKind, setCategory, setRate, preview };
}
