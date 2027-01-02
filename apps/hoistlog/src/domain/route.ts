/**
 * Route maths: next due dates, task status, per-unit and per-building summaries, route ordering,
 * visit effects and the monthly summary plan. Pure functions of records and a "today" date key.
 */
import { addMonths, daysBetween, endOfMonth, monthKey, monthName, startOfMonth, type DateKey } from './dates.ts';
import type { Building, CompletedTask, Finding, Task, Unit, Visit } from './model.ts';

export type TaskStatus = 'overdue' | 'dueMonth' | 'ok' | 'noDate';

export const STATUS_WORD: Readonly<Record<TaskStatus, string>> = {
  overdue: 'OVERDUE',
  dueMonth: 'DUE THIS MONTH',
  ok: 'OK',
  noDate: 'NO DATE',
};

/** Short word for the 88pt shaft cells. */
export const STATUS_SHORT: Readonly<Record<TaskStatus, string>> = {
  overdue: 'OVERDUE',
  dueMonth: 'DUE',
  ok: 'OK',
  noDate: 'NO DATE',
};

/** Next due = last done + interval months, clamped to month end. Null when no last-done date exists. */
export function nextDue(task: Pick<Task, 'lastDone' | 'intervalMonths'>): DateKey | null {
  return task.lastDone ? addMonths(task.lastDone, task.intervalMonths) : null;
}

export interface TaskState {
  readonly status: TaskStatus;
  readonly nextDue: DateKey | null;
  /** Days from today to the due date; negative when overdue. Null with no date. */
  readonly daysToDue: number | null;
}

/** Overdue: due before today. Due this month: due today or later in the current calendar month. */
export function taskState(task: Pick<Task, 'lastDone' | 'intervalMonths'>, today: DateKey): TaskState {
  const due = nextDue(task);
  if (due === null) return { status: 'noDate', nextDue: null, daysToDue: null };
  const days = daysBetween(today, due);
  if (days < 0) return { status: 'overdue', nextDue: due, daysToDue: days };
  if (monthKey(due) === monthKey(today)) return { status: 'dueMonth', nextDue: due, daysToDue: days };
  return { status: 'ok', nextDue: due, daysToDue: days };
}

export function describeDue(state: TaskState): string {
  if (state.nextDue === null || state.daysToDue === null) return 'No last-done date recorded';
  const d = state.daysToDue;
  if (d < -1) return `Overdue by ${-d} days (due ${state.nextDue})`;
  if (d === -1) return `Overdue by 1 day (due ${state.nextDue})`;
  if (d === 0) return `Due today (${state.nextDue})`;
  if (d === 1) return `Due tomorrow (${state.nextDue})`;
  return `Due ${state.nextDue}, in ${d} days`;
}

/** Initials of a task name, up to four letters, for the shaft cells ("Monthly maintenance visit" gives MMV). */
export function taskCode(name: string): string {
  const words = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length === 0) return '—';
  if (words.length === 1) return (words[0] ?? '').slice(0, 4).toUpperCase();
  return words.slice(0, 4).map((w) => w.charAt(0)).join('').toUpperCase();
}

export function intervalText(months: number): string {
  return months === 1 ? 'Every month' : months === 12 ? 'Every year' : months % 12 === 0 ? `Every ${months / 12} years` : `Every ${months} months`;
}

export function isOpen(finding: Pick<Finding, 'closedOn'>): boolean {
  return finding.closedOn === null;
}

const PRIORITY_RANK = { high: 0, med: 1, low: 2 } as const;

/** Open findings first (high priority first, oldest first), then closed (newest closed first). */
export function sortFindings(findings: readonly Finding[]): Finding[] {
  return [...findings].sort((a, b) => {
    const open = Number(isOpen(b)) - Number(isOpen(a));
    if (open !== 0) return open;
    if (isOpen(a)) return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.openedOn.localeCompare(b.openedOn) || a.id.localeCompare(b.id);
    return (b.closedOn ?? '').localeCompare(a.closedOn ?? '') || a.id.localeCompare(b.id);
  });
}

export function sortVisits(visits: readonly Visit[]): Visit[] {
  return [...visits].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export interface Counts {
  readonly overdue: number;
  readonly dueMonth: number;
  readonly ok: number;
  readonly noDate: number;
  readonly openFindings: number;
}

const ZERO: Counts = { overdue: 0, dueMonth: 0, ok: 0, noDate: 0, openFindings: 0 };

export function countTasks(tasks: readonly Task[], findings: readonly Finding[], today: DateKey): Counts {
  let counts: Counts = { ...ZERO, openFindings: findings.filter(isOpen).length };
  for (const task of tasks) {
    const { status } = taskState(task, today);
    counts = { ...counts, [status]: counts[status] + 1 };
  }
  return counts;
}

export interface UnitSummary {
  readonly unit: Unit;
  readonly tasks: readonly Task[];
  readonly counts: Counts;
}

export interface BuildingSummary {
  readonly building: Building;
  readonly units: readonly UnitSummary[];
  readonly counts: Counts;
}

export function summarizeUnit(unit: Unit, tasks: readonly Task[], findings: readonly Finding[], today: DateKey): UnitSummary {
  const own = tasks.filter((t) => t.unitId === unit.id).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return { unit, tasks: own, counts: countTasks(own, findings.filter((f) => f.unitId === unit.id), today) };
}

function sumCounts(parts: readonly Counts[]): Counts {
  return parts.reduce<Counts>((acc, c) => ({
    overdue: acc.overdue + c.overdue, dueMonth: acc.dueMonth + c.dueMonth, ok: acc.ok + c.ok,
    noDate: acc.noDate + c.noDate, openFindings: acc.openFindings + c.openFindings,
  }), ZERO);
}

export function summarizeBuilding(
  building: Building, units: readonly Unit[], tasks: readonly Task[], findings: readonly Finding[], today: DateKey,
): BuildingSummary {
  const own = units
    .filter((u) => u.buildingId === building.id)
    .sort((a, b) => a.designation.localeCompare(b.designation, undefined, { numeric: true }) || a.id.localeCompare(b.id))
    .map((u) => summarizeUnit(u, tasks, findings, today));
  return { building, units: own, counts: sumCounts(own.map((u) => u.counts)) };
}

/** Route order: most overdue tasks, then most due this month, then most open findings, then name. */
export function routeOrder(
  buildings: readonly Building[], units: readonly Unit[], tasks: readonly Task[], findings: readonly Finding[], today: DateKey,
): BuildingSummary[] {
  return buildings
    .map((b) => summarizeBuilding(b, units, tasks, findings.filter((f) => f.buildingId === b.id), today))
    .sort((a, b) => b.counts.overdue - a.counts.overdue
      || b.counts.dueMonth - a.counts.dueMonth
      || b.counts.openFindings - a.counts.openFindings
      || a.building.name.localeCompare(b.building.name)
      || a.building.id.localeCompare(b.building.id));
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** "2 overdue · 3 due this month · 1 open finding"; zero parts are left out. */
export function describeCounts(c: Counts, unitCount?: number): string {
  const parts: string[] = [];
  if (c.overdue > 0) parts.push(`${c.overdue} overdue`);
  if (c.dueMonth > 0) parts.push(`${c.dueMonth} due this month`);
  if (c.openFindings > 0) parts.push(plural(c.openFindings, 'open finding', 'open findings'));
  if (c.noDate > 0) parts.push(`${c.noDate} with no date`);
  if (parts.length > 0) return parts.join(' · ');
  if (unitCount === 0) return 'No units yet';
  return c.ok > 0 ? 'Nothing due this month' : 'No tasks yet';
}

export function totalCounts(summaries: readonly BuildingSummary[]): Counts {
  return sumCounts(summaries.map((s) => s.counts));
}

/** Tasks completed by a visit move their last-done date forward, never backward. Returns new tasks. */
export function applyVisit(tasks: readonly Task[], visit: Visit): Task[] {
  const done = new Set(visit.completed.map((c) => c.taskId).filter((id): id is string => id !== null));
  return tasks.map((t) => {
    if (!done.has(t.id) || t.unitId !== visit.unitId) return t;
    return t.lastDone === null || t.lastDone < visit.date ? { ...t, lastDone: visit.date } : t;
  });
}

/** Ids of tasks that are overdue or due this month on `today`, in input order. Never ok or no-date tasks. */
export function dueTaskIds(tasks: readonly Task[], today: DateKey): string[] {
  return tasks
    .filter((t) => {
      const { status } = taskState(t, today);
      return status === 'overdue' || status === 'dueMonth';
    })
    .map((t) => t.id);
}

export function completedFrom(tasks: readonly Task[], selectedIds: readonly string[]): CompletedTask[] {
  const picked = new Set(selectedIds);
  return tasks.filter((t) => picked.has(t.id)).map((t) => ({ taskId: t.id, name: t.name }));
}

export interface MonthlySummary {
  readonly on: DateKey;
  readonly title: string;
  readonly body: string;
}

/** First days of the months from today onward (today counts when it is the 1st). */
export function upcomingFirsts(today: DateKey, count: number): DateKey[] {
  const start = startOfMonth(today);
  const firsts: DateKey[] = [];
  for (let i = 0; i < count + 1 && firsts.length < count; i++) {
    const first = addMonths(start, i);
    if (daysBetween(today, first) >= 0) firsts.push(first);
  }
  return firsts;
}

/**
 * Summary text for each upcoming 1st: tasks whose next due date falls on or before the end of that month
 * (overdue ones included) and open findings, from the records as they are now.
 */
export function monthlySummaries(today: DateKey, tasks: readonly Task[], findings: readonly Finding[], count: number): MonthlySummary[] {
  return summaryFacts(today, tasks, findings, count).map(({ on, due, open }) => {
    const month = monthName(on);
    const parts = [`${plural(due, 'task', 'tasks')} due or overdue by the end of ${month}`, plural(open, 'open finding', 'open findings')];
    return {
      on,
      title: `HoistLog: ${month} route`,
      body: `${parts.join(' · ')}. Counted from your records when you last opened the app.`,
    };
  });
}

export interface SummaryFacts {
  readonly on: DateKey;
  /** Tasks whose next due date falls on or before the end of that month, overdue ones included. */
  readonly due: number;
  readonly open: number;
}

/** The counts behind each upcoming 1st's summary, from the records as they are now. Words are left to the caller. */
export function summaryFacts(today: DateKey, tasks: readonly Task[], findings: readonly Finding[], count: number): SummaryFacts[] {
  const open = findings.filter(isOpen).length;
  return upcomingFirsts(today, count).map((on) => {
    const last = endOfMonth(on);
    const due = tasks.filter((t) => {
      const d = nextDue(t);
      return d !== null && daysBetween(d, last) >= 0;
    }).length;
    return { on, due, open };
  });
}
