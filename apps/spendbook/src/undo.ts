import { MAX_EXPENSES, type Expense } from './domain.ts';

/** How long a delete can be undone. */
export const UNDO_MS = 10_000;

/**
 * Rebuilds the list after a delete is undone. Keeps the original order of the snapshot, uses the current
 * version of any item edited since, drops items removed some other way, and appends entries added since.
 * Never mutates its inputs and never repeats an id.
 */
export function restoreRemoved(current: readonly Expense[], snapshot: readonly Expense[], removedIds: ReadonlySet<string>): Expense[] {
  const currentById = new Map(current.map((e) => [e.id, e] as const));
  const snapshotIds = new Set(snapshot.map((e) => e.id));
  const seen = new Set<string>();
  const out: Expense[] = [];
  for (const item of snapshot) {
    if (seen.has(item.id)) continue;
    const now = currentById.get(item.id);
    if (now) { out.push(now); seen.add(item.id); }
    else if (removedIds.has(item.id)) { out.push(item); seen.add(item.id); }
  }
  for (const item of current) {
    if (!snapshotIds.has(item.id) && !seen.has(item.id)) { out.push(item); seen.add(item.id); }
  }
  return out.slice(0, MAX_EXPENSES);
}
