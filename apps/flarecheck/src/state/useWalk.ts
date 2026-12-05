import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import type { FlashListRef } from '@shopify/flash-list';
import { getInspection, listResults, saveResult } from '../data/repository';
import { flattenItems, type FlatItem } from '../domain/checklist.ts';
import { answerItem, makeResult, nextUnansweredIndex, progress, resultMap } from '../domain/inspection.ts';
import { MAX_NOTE, type Inspection, type ItemResult, type ResultValue, type Severity } from '../domain/types.ts';

export type WalkRow =
  | { readonly t: 'section'; readonly key: string; readonly title: string }
  | { readonly t: 'item'; readonly key: string; readonly item: FlatItem };

export function buildRows(items: readonly FlatItem[]): { rows: WalkRow[]; indexByKey: Map<string, number> } {
  const rows: WalkRow[] = [];
  const indexByKey = new Map<string, number>();
  let section = '';
  for (const item of items) {
    if (item.sectionId !== section) {
      section = item.sectionId;
      rows.push({ t: 'section', key: `section-${item.sectionId}`, title: item.sectionTitle });
    }
    indexByKey.set(item.key, rows.length);
    rows.push({ t: 'item', key: item.key, item });
  }
  return { rows, indexByKey };
}

/** Loads one draft inspection and writes every answer to the database the moment it is given. */
export function useWalk(id: string | undefined) {
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [missing, setMissing] = useState(false);
  const [results, setResults] = useState<ItemResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const resultsRef = useRef<ItemResult[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const listRef = useRef<FlashListRef<WalkRow> | null>(null);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    Promise.all([getInspection(id), listResults(id)])
      .then(([i, r]) => {
        if (!alive) return;
        if (!i) { setMissing(true); return; }
        resultsRef.current = r;
        setInspection(i);
        setResults(r);
      })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e.message : 'This inspection could not be opened.'); });
    return () => { alive = false; };
  }, [id]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => sub.remove();
  }, []);

  const items = useMemo(() => (inspection ? flattenItems(inspection.sections) : []), [inspection]);
  const { rows, indexByKey } = useMemo(() => buildRows(items), [items]);
  const byKey = useMemo(() => resultMap(results), [results]);
  const summary = useMemo(() => (inspection ? progress(inspection, results) : null), [inspection, results]);

  const persist = useCallback((r: ItemResult) => {
    queue.current = queue.current
      .then(() => saveResult(r))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'An answer could not be saved.'));
  }, []);

  /** `shown` lets the UI keep untrimmed text while typing; the cleaned `r` is what is saved. */
  const apply = useCallback((r: ItemResult, shown: ItemResult = r) => {
    const next = [...resultsRef.current.filter((x) => x.itemKey !== r.itemKey), shown];
    resultsRef.current = next;
    setResults(next);
    persist(r);
    return next;
  }, [persist]);

  const scrollTo = useCallback((key: string | null, animated: boolean) => {
    const index = nextUnansweredIndex(items, resultsRef.current, key);
    const row = index === null ? undefined : indexByKey.get(items[index]?.key ?? '');
    if (row === undefined) return;
    setTimeout(() => { void listRef.current?.scrollToIndex({ index: row, animated, viewPosition: 0.2 }); }, 60);
  }, [items, indexByKey]);

  const answer = useCallback((item: FlatItem, value: ResultValue) => {
    if (!id) return;
    apply(answerItem(id, item.key, value, resultsRef.current.find((r) => r.itemKey === item.key)));
    // A deficient answer stays in view so the severity and note can be filled in.
    if (value !== 'deficient') scrollTo(item.key, !reduceMotion);
  }, [id, apply, scrollTo, reduceMotion]);

  const setSeverity = useCallback((item: FlatItem, severity: Severity) => {
    const prev = resultsRef.current.find((r) => r.itemKey === item.key);
    if (prev?.result === 'deficient') apply(makeResult({ ...prev, severity }));
  }, [apply]);

  const setNote = useCallback((item: FlatItem, note: string) => {
    const prev = resultsRef.current.find((r) => r.itemKey === item.key);
    if (prev?.result !== 'deficient') return;
    const saved = makeResult({ ...prev, note });
    // Keep the raw text on screen so a space typed at the end is not trimmed away mid-word.
    apply(saved, { ...saved, note: note.slice(0, MAX_NOTE) });
  }, [apply]);

  /** Resolves once every queued write has reached the database. */
  const flush = useCallback(() => queue.current, []);

  return { inspection, missing, results, byKey, summary, items, rows, error, setError, listRef, answer, setSeverity, setNote, flush, scrollTo };
}
