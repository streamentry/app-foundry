import { closedAt, stageOf, type Hire, type Side, type Stage, type View } from './hire.ts';

export type Progress = {
  readonly total: number;
  readonly matched: number;
  readonly skipped: number;
  readonly left: number;
  readonly changed: number;
};
export function progress({ views }: Hire): Progress {
  const matched = views.filter((v) => v.back !== null).length;
  const skipped = views.filter((v) => v.back === null && v.skip !== null).length;
  const changed = views.filter((v) => v.changed !== null).length;
  return { total: views.length, matched, skipped, left: views.length - matched - skipped, changed };
}
export function sayProgress(hire: Hire): string {
  if (stageOf(hire) === 'collecting')
    return `${hire.views.filter((v) => v.out !== null).length} of ${hire.views.length} taken`;
  const { total, matched, skipped } = progress(hire);
  return `${matched} of ${total} matched${skipped > 0 ? `, ${skipped} skipped` : ''}`;
}

const isOpen = (view: View, side: Side): boolean =>
  side === 'out' ? view.out === null : view.back === null && view.skip === null;

/** The next view without a picture after this one, starting over at the end. Null when none is left. */
export function nextOpen({ views }: Hire, side: Side, after: string | null): string | null {
  const start = views.findIndex((v) => v.id === after) + 1;
  const lap = [...views.slice(start), ...views.slice(0, start)];
  return lap.find((v) => isOpen(v, side))?.id ?? null;
}

const shotsOf = ({ views }: Hire) =>
  views.flatMap((v) => [v.out, v.back]).filter((s) => s !== null);
export const filesOf = (hire: Hire): readonly string[] =>
  shotsOf(hire).flatMap((s) => (s.file === null ? [] : [s.file]));
export const bytesOf = (hire: Hire): number =>
  shotsOf(hire).reduce((sum, s) => sum + (s.file === null ? 0 : s.bytes), 0);

export type Group = { readonly key: 'out' | 'deposit' | 'closed'; readonly hires: readonly Hire[] };
const GROUP: Readonly<Record<Stage, Group['key']>> = {
  collecting: 'out',
  away: 'out',
  deposit: 'deposit',
  closed: 'closed',
};
/** A walk-round that is not finished comes first; then the nearest return, with the undated last. */
const rank = (h: Hire): number =>
  stageOf(h) === 'collecting' ? -Infinity : (h.dueAt ?? Number.MAX_SAFE_INTEGER);
const compare = (a: number, b: number): number => (a === b ? 0 : a < b ? -1 : 1);

export function order(hires: readonly Hire[]): readonly Group[] {
  const of = (key: Group['key']): Hire[] => hires.filter((h) => GROUP[stageOf(h)] === key);
  const groups: readonly Group[] = [
    { key: 'out', hires: of('out').sort((a, b) => compare(rank(a), rank(b)) || b.outAt - a.outAt) },
    { key: 'deposit', hires: of('deposit').sort((a, b) => (a.backAt ?? 0) - (b.backAt ?? 0)) },
    { key: 'closed', hires: of('closed').sort((a, b) => (closedAt(b) ?? 0) - (closedAt(a) ?? 0)) },
  ];
  return groups.filter((g) => g.hires.length > 0);
}

/** Names used before, latest first, for one-touch entry. */
export function usedBefore(
  hires: readonly Hire[],
  field: 'thing' | 'firm',
  most = 5,
): readonly string[] {
  const names = [...hires].sort((a, b) => b.outAt - a.outAt).map((h) => h[field]);
  return [...new Set(names)].slice(0, most);
}
export function search(hires: readonly Hire[], typed: string): readonly Hire[] {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return hires.filter((h) => {
    const text = `${h.thing} ${h.firm} ${h.agreement}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
