import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState as RNAppState } from 'react-native';
import { createNewBid, deleteDraftBid, listBids, listTombstones, loadNextNumber, loadSettings, saveBid } from '../data/repository';
import { DEFAULT_SETTINGS, dateKey, summarizeBid, type Bid, type BidSummary, type NewBid, type Settings, type Tombstone } from '../domain/index.ts';

export interface BidEntry { readonly bid: Bid; readonly summary: BidSummary }

interface Records {
  readonly loading: boolean;
  readonly error: string | null;
  readonly entries: readonly BidEntry[];
  readonly tombstones: readonly Tombstone[];
  readonly nextNumber: number;
  readonly settings: Settings;
  readonly today: string;
  refresh: () => Promise<void>;
  /** Saves a changed bid (edit, status change or selection) and replaces it in memory. */
  commit: (next: Bid) => Promise<void>;
  addBid: (input: NewBid) => Promise<Bid>;
  removeDraft: (id: string) => Promise<void>;
}

const RecordsContext = createContext<Records | null>(null);

const entryOf = (bid: Bid): BidEntry => ({ bid, summary: summarizeBid(bid) });

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<readonly BidEntry[]>([]);
  const [tombstones, setTombstones] = useState<readonly Tombstone[]>([]);
  const [nextNumber, setNextNumber] = useState(1);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState(() => dateKey(new Date()));

  const refresh = useCallback(async () => {
    try {
      const [bids, tombs, next, s] = await Promise.all([listBids(), listTombstones(), loadNextNumber(), loadSettings()]);
      setEntries(bids.map(entryOf));
      setTombstones(tombs);
      setNextNumber(next);
      setSettings(s);
      setError(null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Your records could not be opened.');
    } finally {
      setLoading(false);
      setToday(dateKey(new Date()));
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (state) => {
      if (state === 'active') setToday(dateKey(new Date()));
    });
    return () => sub.remove();
  }, []);

  const commit = useCallback(async (next: Bid) => {
    const stored = await saveBid(next);
    setEntries((prev) => prev.map((e) => (e.bid.id === stored.id ? entryOf(stored) : e)));
  }, []);

  const addBid = useCallback(async (input: NewBid) => {
    const bid = await createNewBid(input, dateKey(new Date()));
    setEntries((prev) => [entryOf(bid), ...prev]);
    setNextNumber(bid.number + 1);
    return bid;
  }, []);

  const removeDraft = useCallback(async (id: string) => {
    await deleteDraftBid(id, dateKey(new Date()));
    await refresh();
  }, [refresh]);

  const records = useMemo<Records>(
    () => ({ loading, error, entries, tombstones, nextNumber, settings, today, refresh, commit, addBid, removeDraft }),
    [loading, error, entries, tombstones, nextNumber, settings, today, refresh, commit, addBid, removeDraft],
  );
  return <RecordsContext.Provider value={records}>{children}</RecordsContext.Provider>;
}

export function useRecords(): Records {
  const value = useContext(RecordsContext);
  if (!value) throw new Error('useRecords must be used inside AppStateProvider');
  return value;
}

/** The bid with this id, or null once it has been deleted. */
export function useBid(id: string | undefined): BidEntry | null {
  const { entries } = useRecords();
  return useMemo(() => entries.find((e) => e.bid.id === id) ?? null, [entries, id]);
}
