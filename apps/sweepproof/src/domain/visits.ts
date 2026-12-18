import { dateKey } from './dates.ts';
import { orderedChecklist } from './sites.ts';
import {
  SKIP_REASONS, UNFINISHED_AFTER_MS,
  type Addendum, type Area, type ResultState, type SkipReason, type Task, type TaskResult, type Visit, type VisitCounts, type VisitStatus,
} from './types.ts';
import { cleanId, cleanText } from './validate.ts';

const MAX_NOTE = 200;
export const MAX_VISIT_NOTES = 2000;

export const isOpen = (v: Visit): boolean => v.endedAt === null && v.voidedAt === null;
export const isVoid = (v: Visit): boolean => v.voidedAt !== null;

/** Whole minutes between two instants, rounded half up. */
export const minutesBetween = (start: number, end: number): number => Math.floor((end - start) / 60_000 + 0.5);

/** Starts a visit and snapshots the site's checklist into pending results. */
export function startVisit(args: {
  id: string; siteId: string; areas: readonly Area[]; tasks: readonly Task[]; cleaner: string; now: number;
}): Visit {
  const results: TaskResult[] = [];
  for (const group of orderedChecklist(args.siteId, args.areas, args.tasks)) {
    for (const t of group.tasks) {
      results.push({
        taskId: t.id, areaName: group.area.name, taskName: t.name, position: results.length,
        state: 'pending', skipReason: null, note: '',
      });
    }
  }
  return {
    id: cleanId(args.id, 'Visit id'),
    siteId: cleanId(args.siteId, 'Site id'),
    date: dateKey(args.now),
    cleaner: cleanText(args.cleaner, 'Cleaner name', 80),
    startedAt: args.now,
    endedAt: null,
    durationMinutes: null,
    notes: '',
    voidReason: null,
    voidedAt: null,
    results,
    addenda: [],
  };
}

function requireOpen(visit: Visit): void {
  if (visit.voidedAt !== null) throw new RangeError('This visit was voided and can no longer change');
  if (visit.endedAt !== null) throw new RangeError('A closed visit cannot be edited. Add an addendum instead');
}

/**
 * Sets one task's result. Skipped needs a reason, Issue needs a short note, Done and Pending clear both.
 */
export function setTaskResult(
  visit: Visit, taskId: string, state: ResultState, detail: { skipReason?: SkipReason | null; note?: string } = {},
): Visit {
  requireOpen(visit);
  if (!visit.results.some((r) => r.taskId === taskId)) throw new RangeError('That task is not part of this visit');
  let skipReason: SkipReason | null = null;
  let note = '';
  if (state === 'skipped') {
    if (!detail.skipReason || !SKIP_REASONS.includes(detail.skipReason)) throw new RangeError('Pick a reason for skipping');
    skipReason = detail.skipReason;
    note = cleanText(detail.note ?? '', 'Note', MAX_NOTE);
  } else if (state === 'issue') {
    note = cleanText(detail.note ?? '', 'Issue note', MAX_NOTE, true);
  }
  return {
    ...visit,
    results: visit.results.map((r) => (r.taskId === taskId ? { ...r, state, skipReason, note } : r)),
  };
}

/**
 * Marks the still-pending tasks among taskIds as done. Skipped, issue and done results are left as they are.
 * Returns the new visit and the ids that actually changed, in checklist order.
 */
export function markPendingDone(visit: Visit, taskIds: readonly string[]): { visit: Visit; changed: string[] } {
  requireOpen(visit);
  const known = new Set(visit.results.map((r) => r.taskId));
  if (taskIds.some((id) => !known.has(id))) throw new RangeError('That task is not part of this visit');
  const wanted = new Set(taskIds);
  const changed: string[] = [];
  const results = visit.results.map((r): TaskResult => {
    if (!wanted.has(r.taskId) || r.state !== 'pending') return r;
    changed.push(r.taskId);
    return { ...r, state: 'done', skipReason: null, note: '' };
  });
  return { visit: { ...visit, results }, changed };
}

export function updateVisitText(visit: Visit, patch: { cleaner?: string; notes?: string }): Visit {
  requireOpen(visit);
  return {
    ...visit,
    cleaner: patch.cleaner === undefined ? visit.cleaner : cleanText(patch.cleaner, 'Cleaner name', 80),
    notes: patch.notes === undefined ? visit.notes : cleanText(patch.notes, 'Notes', MAX_VISIT_NOTES),
  };
}

/** Closes an open visit. Also used to close an unfinished visit with an edited end time. */
export function finishVisit(visit: Visit, endedAt: number, now: number): Visit {
  requireOpen(visit);
  if (!Number.isSafeInteger(endedAt)) throw new RangeError('End time is not valid');
  if (endedAt < visit.startedAt) throw new RangeError('End time cannot be before the start');
  if (endedAt > now) throw new RangeError('End time cannot be in the future');
  return { ...visit, endedAt, durationMinutes: minutesBetween(visit.startedAt, endedAt) };
}

/** A void visit stays in history with its reason and is left out of counts. */
export function voidVisit(visit: Visit, reason: string, at: number): Visit {
  if (visit.voidedAt !== null) throw new RangeError('This visit is already void');
  return { ...visit, voidReason: cleanText(reason, 'Reason', MAX_NOTE, true), voidedAt: at };
}

/** The only way to correct a closed visit: a new dated entry. */
export function addAddendum(visit: Visit, id: string, text: string, at: number): Visit {
  if (visit.voidedAt !== null) throw new RangeError('A void visit cannot take addenda');
  if (visit.endedAt === null) throw new RangeError('Finish the visit before adding an addendum');
  const entry: Addendum = { id: cleanId(id, 'Addendum id'), visitId: visit.id, text: cleanText(text, 'Addendum', 500, true), at };
  return { ...visit, addenda: [...visit.addenda, entry] };
}

export function visitCounts(visit: Visit): VisitCounts {
  const count = (s: ResultState): number => visit.results.filter((r) => r.state === s).length;
  return { done: count('done'), skipped: count('skipped'), issues: count('issue'), pending: count('pending'), total: visit.results.length };
}

export function visitStatus(visit: Visit, now: number): VisitStatus {
  if (visit.voidedAt !== null) return 'void';
  if (visit.endedAt === null) return now - visit.startedAt > UNFINISHED_AFTER_MS ? 'unfinished' : 'inProgress';
  return visitCounts(visit).issues > 0 ? 'doneWithIssues' : 'done';
}

export const STATUS_WORD: Readonly<Record<VisitStatus | 'expected' | 'missed' | 'notExpected', string>> = {
  inProgress: 'In progress',
  unfinished: 'Unfinished',
  done: 'Done',
  doneWithIssues: 'Done with issues',
  void: 'Void',
  expected: 'Expected',
  missed: 'Missed',
  notExpected: 'Not expected',
};

/** Newest first, by start time. */
export const sortVisitsNewest = (visits: readonly Visit[]): Visit[] => visits.slice().sort((a, b) => b.startedAt - a.startedAt);

export interface ResultGroup {
  readonly areaName: string;
  readonly results: readonly TaskResult[];
  readonly done: number;
}

/** Results grouped by area in checklist order (consecutive results with the same area name). */
export function groupResultsByArea(visit: Visit): ResultGroup[] {
  const groups: { areaName: string; results: TaskResult[] }[] = [];
  for (const r of visit.results.slice().sort((a, b) => a.position - b.position)) {
    const last = groups[groups.length - 1];
    if (last && last.areaName === r.areaName) last.results.push(r);
    else groups.push({ areaName: r.areaName, results: [r] });
  }
  return groups.map((g) => ({ ...g, done: g.results.filter((r) => r.state === 'done').length }));
}
