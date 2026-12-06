import { useLocalSearchParams } from 'expo-router';
import type { Entry, EntryKind } from '../domain/index.ts';
import { useApp } from '../state/AppState';

type OfKind<K extends EntryKind> = Extract<Entry, { kind: K }>;

/** The entry being edited, when the form was opened with an `id` of the right kind. `missing` is true for a stale id. */
export function useEditing<K extends EntryKind>(kind: K): { id: string | undefined; existing: OfKind<K> | undefined; missing: boolean } {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { records } = useApp();
  const found = id ? records.entries.find((e) => e.id === id) : undefined;
  const existing = found && found.kind === kind ? (found as OfKind<K>) : undefined;
  return { id, existing, missing: Boolean(id) && !existing };
}
