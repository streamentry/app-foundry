import { useSyncExternalStore } from 'react';
import Storage from 'expo-sqlite/kv-store';
import { INITIAL, parseState, type ConverterState } from './state';
import { EMPTY_REVIEW, parseReviewLog, type ReviewLog } from './review';

const STATE_KEY = 'swapscale.state.v1';
const REVIEW_KEY = 'swapscale.review.v1';

interface Snapshot { ready: boolean; converter: ConverterState }
let snapshot: Snapshot = { ready: false, converter: INITIAL };
let review: ReviewLog = EMPTY_REVIEW;
let demo = false;
const listeners = new Set<() => void>();

function emit(next: Snapshot): void {
  snapshot = next;
  for (const l of listeners) l();
}

let loading: Promise<void> | null = null;
/**
 * Loads saved state once. A record that cannot be read is kept under `<key>.unreadable` (an existing copy is never
 * replaced) and the converter opens with its defaults; it holds only preferences, so nothing else is lost.
 */
export function load(): Promise<void> {
  loading ??= Promise.all([Storage.getItem(STATE_KEY), Storage.getItem(REVIEW_KEY), Storage.getItem(`${STATE_KEY}.unreadable`)])
    .then(([raw, rawReview, existingCopy]) => {
      const { state, ok } = parseState(raw);
      if (!ok && raw !== null && existingCopy === null) void Storage.setItem(`${STATE_KEY}.unreadable`, raw);
      review = parseReviewLog(rawReview);
      emit({ ready: true, converter: state });
    })
    .catch(() => emit({ ready: true, converter: INITIAL }));
  return loading;
}

let writeTimer: ReturnType<typeof setTimeout> | null = null;
/** Applies a change now and writes it shortly after (typing stays instant; the last value always lands). */
export function update(next: ConverterState): void {
  if (next === snapshot.converter) return;
  emit({ ...snapshot, converter: next });
  if (demo) return;
  if (writeTimer) clearTimeout(writeTimer);
  writeTimer = setTimeout(flush, 400);
}

/** Writes pending state immediately (the app is leaving the foreground). */
export function flush(): void {
  if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; }
  if (!demo && snapshot.ready) void Storage.setItem(STATE_KEY, JSON.stringify(snapshot.converter));
}

export function getReviewLog(): ReviewLog {
  return review;
}

export function saveReviewLog(next: ReviewLog): void {
  review = next;
  if (!demo) void Storage.setItem(REVIEW_KEY, JSON.stringify(next));
}

/** Screenshot builds only: shows a state without writing anything. */
export function setDemo(converter: ConverterState): void {
  demo = true;
  emit({ ready: true, converter });
}

export function isDemo(): boolean {
  return demo;
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export function useStore(): Snapshot {
  return useSyncExternalStore(subscribe, () => snapshot);
}
