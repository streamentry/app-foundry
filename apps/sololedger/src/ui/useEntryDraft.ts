import { useCallback, useMemo, useState } from 'react';
import {
  adjustmentDraft, amountToKeypadText, amountsOf, entryDefaults, fieldsChanged, parseMoney, pressKey, repeatValues, trimTrailingPoint, type Amounts, type Category, type Entry, type EntryKind, type KeypadKey, type TaxMode, type TaxRate,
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

type DraftDefaults = Pick<Draft, 'categoryId' | 'rateKey' | 'taxBps' | 'taxMode' | 'method'>;

const DEFAULT_CATEGORY: Readonly<Record<EntryKind, string>> = { income: 'cat-sales', expense: 'cat-supplies' };

function defaultCategory(kind: EntryKind, categories: readonly Category[]): string | null {
  return categories.find((c) => c.id === DEFAULT_CATEGORY[kind])?.id ?? categories[0]?.id ?? null;
}

/** Defaults for a new entry of `kind`, copied from the last active entry of that kind. Null when there is none. */
function draftDefaults(entries: readonly Entry[], kind: EntryKind, rates: readonly TaxRate[], categories: readonly Category[], sep: DecimalSep): DraftDefaults | null {
  const d = entryDefaults(entries, kind, rates, categories);
  if (!d) return null;
  const choice = rateChoices(rates, sep, d.taxBps).find((c) => c.bps === d.taxBps);
  return {
    categoryId: d.categoryId ?? defaultCategory(kind, categories),
    rateKey: choice?.key ?? 'none',
    taxBps: choice ? d.taxBps : 0,
    taxMode: choice ? d.taxMode : 'includes',
    method: d.method,
  };
}

/** The entry to start from: the stored entry when editing, an adjusting draft when correcting, otherwise a blank one. A repeat is a new entry, so it returns null. */
export function startingEntry(records: { entries: readonly Entry[] }, params: { id?: string; adjusts?: string; repeat?: string }, today: string): Entry | null {
  if (params.id) return records.entries.find((e) => e.id === params.id) ?? null;
  const original = params.adjusts ? records.entries.find((e) => e.id === params.adjusts) : undefined;
  return original ? adjustmentDraft(original, { id: 'draft', number: 1, date: today }) : null;
}

interface InitialDraft { readonly draft: Draft; readonly filledFrom: EntryKind | null }

function repeatDraft(source: Entry, rates: readonly TaxRate[], categories: readonly Category[], today: string, sep: DecimalSep): Draft {
  const v = repeatValues(source, rates, categories, today);
  const choice = rateChoices(rates, sep, v.taxBps).find((c) => c.bps === v.taxBps);
  return {
    amountText: amountToKeypadText(v.amountMinor), kind: v.kind, date: v.date, description: v.description, categoryId: v.categoryId ?? defaultCategory(v.kind, categories),
    rateKey: choice?.key ?? 'none', taxBps: v.taxBps, taxMode: v.taxMode, method: v.method, note: '',
  };
}

function initialDraft(base: Entry | null, repeatOf: Entry | null, rates: readonly TaxRate[], categories: readonly Category[], entries: readonly Entry[], today: string, sep: DecimalSep): InitialDraft {
  if (!base && repeatOf) return { draft: repeatDraft(repeatOf, rates, categories, today, sep), filledFrom: null };
  if (!base) {
    const blank: Draft = { amountText: '', kind: 'expense', date: today, description: '', categoryId: defaultCategory('expense', categories), rateKey: 'none', taxBps: 0, taxMode: 'includes', method: '', note: '' };
    const fromLast = draftDefaults(entries, 'expense', rates, categories, sep);
    return fromLast ? { draft: { ...blank, ...fromLast }, filledFrom: 'expense' } : { draft: blank, filledFrom: null };
  }
  const choice = rateChoices(rates, sep, base.taxBps).find((c) => c.bps === base.taxBps);
  return {
    draft: {
      amountText: amountToKeypadText(base.amountMinor), kind: base.kind, date: base.date, description: base.description, categoryId: base.categoryId,
      rateKey: choice?.key ?? 'none', taxBps: base.taxBps, taxMode: base.taxMode, method: base.method, note: base.note,
    },
    filledFrom: null,
  };
}

/** Form state for the entry sheet, with the live net, tax and gross for the typed amount. */
export function useEntryDraft(args: { base: Entry | null; repeatOf?: Entry | null; rates: readonly TaxRate[]; categories: readonly Category[]; entries: readonly Entry[]; today: string; sep: DecimalSep }) {
  const { base, repeatOf = null, rates, categories, entries, today, sep } = args;
  const [start] = useState<InitialDraft>(() => initialDraft(base, repeatOf, rates, categories, entries, today, sep));
  const [draft, setDraft] = useState<Draft>(start.draft);
  const [filledFrom, setFilledFrom] = useState<EntryKind | null>(start.filledFrom);
  const [touchedCategory, setTouchedCategory] = useState(base !== null);
  const [touchedTax, setTouchedTax] = useState(false);
  const [touchedMethod, setTouchedMethod] = useState(false);
  const patch = useCallback((next: Partial<Draft>) => setDraft((d) => ({ ...d, ...next })), []);
  const key = useCallback((k: KeypadKey) => setDraft((d) => ({ ...d, amountText: pressKey(d.amountText, k) })), []);
  const setKind = useCallback((kind: EntryKind) => {
    if (base !== null) {
      setDraft((d) => ({ ...d, kind, categoryId: touchedCategory ? d.categoryId : defaultCategory(kind, categories) }));
      return;
    }
    const fromLast = draftDefaults(entries, kind, rates, categories, sep);
    const blankTax: DraftDefaults = { categoryId: defaultCategory(kind, categories), rateKey: 'none', taxBps: 0, taxMode: 'includes', method: '' };
    const next = fromLast ?? blankTax;
    setDraft((d) => ({
      ...d,
      kind,
      categoryId: touchedCategory ? d.categoryId : next.categoryId,
      rateKey: touchedTax ? d.rateKey : next.rateKey,
      taxBps: touchedTax ? d.taxBps : next.taxBps,
      taxMode: touchedTax ? d.taxMode : next.taxMode,
      method: touchedMethod ? d.method : next.method,
    }));
    setFilledFrom(fromLast ? kind : null);
  }, [base, categories, entries, rates, sep, touchedCategory, touchedTax, touchedMethod]);
  const setCategory = useCallback((categoryId: string) => { setTouchedCategory(true); patch({ categoryId }); }, [patch]);
  const setRate = useCallback((c: RateChoice) => { setTouchedTax(true); patch({ rateKey: c.key, taxBps: c.bps }); }, [patch]);
  const setTaxMode = useCallback((taxMode: TaxMode) => { setTouchedTax(true); patch({ taxMode }); }, [patch]);
  const setMethod = useCallback((method: string) => { setTouchedMethod(true); patch({ method }); }, [patch]);
  const preview = useMemo<{ amountMinor: number; amounts: Amounts } | null>(() => {
    try {
      const amountMinor = parseMoney(trimTrailingPoint(draft.amountText), '.');
      return amountMinor ? { amountMinor, amounts: amountsOf({ amountMinor, taxBps: draft.taxBps, taxMode: draft.taxMode }) } : null;
    } catch {
      return null;
    }
  }, [draft.amountText, draft.taxBps, draft.taxMode]);
  const changed = fieldsChanged({ ...start.draft }, { ...draft });
  return { draft, patch, key, setKind, setCategory, setRate, setTaxMode, setMethod, preview, filledFrom, changed };
}
