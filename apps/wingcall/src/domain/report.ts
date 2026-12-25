import { isAct, type Recital } from './types.ts';

export type ReportRow = {
  readonly itemId: string;
  /** Epoch ms, as planned at the first tap. */
  readonly plannedAt: number;
  readonly planned: number;
  readonly startedAt: number | null;
  /** Seconds, null when it was skipped or never finished. */
  readonly actual: number | null;
  readonly lateBy: number | null;
  readonly skipped: boolean;
};
export type Report = {
  readonly rows: readonly ReportRow[];
  readonly startedLate: number | null;
  /** Seconds after the planned end; null when the run was closed before its last act. */
  readonly endedLate: number | null;
  /** Of the acts that were timed. */
  readonly playing: { readonly planned: number; readonly actual: number };
  /** Of the welcome, intervals, awards and photos that were timed. */
  readonly resting: { readonly planned: number; readonly actual: number };
  /** Everything between the end of one and the start of the next. */
  readonly between: { readonly actual: number };
  /** Acts that took longer than planned, the longest overrun first, three at most. */
  readonly longest: readonly ReportRow[];
};

const seconds = (ms: number): number => Math.round(ms / 1000);

/** Planned against actual. Null when there was no run. */
export function report(r: Recital): Report | null {
  const { run } = r;
  if (!run || run.marks.length === 0) return null;
  const plan = new Map(run.plan.map((p) => [p.itemId, p]));
  const rows = r.items.flatMap((item, i): ReportRow[] => {
    const p = plan.get(item.id);
    if (!p) return [];
    const mark = run.marks[i];
    const from = mark?.from ?? null;
    const to = mark?.to ?? null;
    const plannedAt = run.zero + p.at * 1000;
    return [
      {
        itemId: item.id,
        plannedAt,
        planned: p.seconds,
        startedAt: from,
        actual: from === null || to === null ? null : seconds(to - from),
        lateBy: from === null ? null : seconds(from - plannedAt),
        skipped: mark !== undefined && from === null,
      },
    ];
  });
  const acts = new Set(r.items.filter(isAct).map((i) => i.id));
  const timed = rows.filter((x) => x.actual !== null && acts.has(x.itemId));
  const breaks = rows.filter((x) => x.actual !== null && !acts.has(x.itemId));
  const sum = (all: readonly ReportRow[]) => ({
    planned: all.reduce((n, x) => n + x.planned, 0),
    actual: all.reduce((n, x) => n + (x.actual ?? 0), 0),
  });
  const over = (x: ReportRow): number => (x.actual ?? 0) - x.planned;
  const played = run.marks.filter((m) => m.from !== null);
  const between = played.reduce((total, m, i) => {
    const last = played[i - 1]?.to ?? null;
    return last === null || m.from === null ? total : total + (m.from - last);
  }, 0);
  const complete = run.endedAt !== null && run.marks.length === r.items.length;
  const first = played[0]?.from ?? null;
  return {
    rows,
    startedLate: first === null ? null : seconds(first - run.zero),
    endedLate:
      complete && run.endedAt !== null && (played.at(-1)?.to ?? null) !== null
        ? seconds(run.endedAt - run.zero) - run.planned
        : null,
    playing: sum(timed),
    resting: sum(breaks),
    between: { actual: seconds(between) },
    longest: timed
      .filter((x) => over(x) > 0)
      .sort((a, b) => over(b) - over(a))
      .slice(0, 3),
  };
}
