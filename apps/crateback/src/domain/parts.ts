import { readBook, type BookResult } from './backup.ts';
import type { Book, Entry } from './types.ts';

/**
 * The book as it is stored: one part for customers and crate types, and one per calendar month of lines, so that
 * booking a stop does not rewrite years of history.
 */
export type Part = { readonly key: string; readonly text: string };
export type PartChange = { readonly write: readonly Part[]; readonly remove: readonly string[] };

export const HEAD = 'head';
const MONTH = 'lines:';
export const PARTS_VERSION = 1;

function byMonth(entries: readonly Entry[]): Map<string, Entry[]> {
  const months = new Map<string, Entry[]>();
  for (const e of entries) {
    const key = MONTH + e.day.slice(0, 7);
    const list = months.get(key);
    if (list) list.push(e);
    else months.set(key, [e]);
  }
  return months;
}

const sameLines = (a: readonly Entry[] | undefined, b: readonly Entry[]): boolean =>
  a !== undefined && a.length === b.length && a.every((e, i) => e === b[i]);

/** The parts to write and remove to get from `saved` to `next`. With nothing saved, everything is written. */
export function changedParts(saved: Book | null, next: Book): PartChange {
  const before = byMonth(saved?.entries ?? []);
  const after = byMonth(next.entries);
  const headChanged =
    saved === null || saved.types !== next.types || saved.customers !== next.customers;
  const head = { version: PARTS_VERSION, types: next.types, customers: next.customers };
  return {
    write: [
      ...(headChanged ? [{ key: HEAD, text: JSON.stringify(head) }] : []),
      ...[...after]
        .filter(([key, lines]) => !sameLines(before.get(key), lines))
        .map(([key, lines]) => ({ key, text: JSON.stringify(lines) })),
    ],
    remove: [...before.keys()].filter((key) => !after.has(key)),
  };
}

/** Puts the stored parts back together and checks the result like a backup file. No parts at all is an empty book. */
export function bookFromParts(parts: readonly Part[]): BookResult {
  if (parts.length === 0) return { ok: true, book: { types: [], customers: [], entries: [] } };
  try {
    const head: unknown = JSON.parse(parts.find((p) => p.key === HEAD)?.text ?? 'null');
    if (typeof head !== 'object' || head === null || !('version' in head))
      return { ok: false, reason: 'bad_shape' };
    if (typeof head.version !== 'number') return { ok: false, reason: 'bad_shape' };
    if (head.version > PARTS_VERSION) return { ok: false, reason: 'newer_version' };
    const entries: unknown[] = [];
    for (const p of [...parts]
      .filter((x) => x.key !== HEAD)
      .sort((a, b) => (a.key < b.key ? -1 : 1))) {
      const lines: unknown = JSON.parse(p.text);
      if (!p.key.startsWith(MONTH) || !Array.isArray(lines))
        return { ok: false, reason: 'bad_shape' };
      for (const line of lines) entries.push(line);
    }
    return readBook({ ...head, entries });
  } catch {
    return { ok: false, reason: 'not_json' };
  }
}
