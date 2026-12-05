import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { listCalculations, listSheets } from '../data/repository';
import { summarizeSheets, type Calculation, type SavedCalculation, type Sheet, type SheetSummary } from '../domain/index.ts';

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly sheets: readonly Sheet[];
  readonly calculations: readonly SavedCalculation[];
  /** Sheets with counts, most recently used first. */
  readonly summaries: readonly SheetSummary[];
  refresh: () => Promise<void>;
}

interface Draft {
  /** The calculation waiting to be saved from the calculator screen. */
  readonly draft: Calculation | null;
  setDraft: (calculation: Calculation | null) => void;
  /** A short confirmation shown on the calculator after a save. */
  readonly notice: string | null;
  setNotice: (text: string | null) => void;
}

const RecordsContext = createContext<Records | null>(null);
const DraftContext = createContext<Draft | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [sheets, setSheets] = useState<Sheet[]>([]);
  const [calculations, setCalculations] = useState<SavedCalculation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Calculation | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [s, c] = await Promise.all([listSheets(), listCalculations()]);
      setSheets(s);
      setCalculations(c);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const records = useMemo<Records>(() => ({
    loading, error, sheets, calculations, refresh, summaries: summarizeSheets(sheets, calculations),
  }), [loading, error, sheets, calculations, refresh]);
  const drafts = useMemo<Draft>(() => ({ draft, setDraft, notice, setNotice }), [draft, notice]);

  return (
    <DraftContext.Provider value={drafts}>
      <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>
    </DraftContext.Provider>
  );
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}

export function useDraft(): Draft {
  const value = useContext(DraftContext);
  if (!value) throw new Error('useDraft must be used inside AppStateProvider');
  return value;
}
