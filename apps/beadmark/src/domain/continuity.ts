import { addDays, daysBetween, type DateKey } from './dates.ts';
import { supersededIds } from './records.ts';
import {
  PROCESS_LABELS,
  type Process,
  type Qualification,
  type Settings,
  type Ticket,
  type Welder,
} from './types.ts';

/**
 * Continuity is derived from the inspection log, never typed.
 * For each welder and qualified process: last use = latest ticket date for that welder and process
 * (ACCEPT or REJECT both count as use), or the qualified-on date when there are no tickets.
 * Lapse date = last use + window days (the last day still inside the window).
 * Tickets that a later correction replaced are ignored. The window is the user's own number.
 */
export type ContinuityStatus = 'ok' | 'dueSoon' | 'lapsed';

export const STATUS_WORDS: Readonly<Record<ContinuityStatus, string>> = {
  ok: 'OK',
  dueSoon: 'DUE SOON',
  lapsed: 'LAPSED',
};

export interface ProcessContinuity {
  readonly qualification: Qualification;
  readonly lastUse: DateKey;
  readonly lastUseFrom: 'ticket' | 'qualification';
  readonly lapseDate: DateKey;
  /** Days from today to the lapse date; negative once lapsed. */
  readonly daysLeft: number;
  readonly status: ContinuityStatus;
  /** Share of the window still remaining, 0 to 1. */
  readonly remaining: number;
}

export interface WelderContinuity {
  readonly welder: Welder;
  /** Soonest lapse first. */
  readonly processes: readonly ProcessContinuity[];
  readonly worstDaysLeft: number | null;
  readonly worstStatus: ContinuityStatus | null;
}

export function classify(daysLeft: number, leadDays: number): ContinuityStatus {
  if (daysLeft < 0) return 'lapsed';
  return daysLeft <= leadDays ? 'dueSoon' : 'ok';
}

const useKey = (welderId: string, process: Process): string => `${welderId}|${process}`;

/** Latest counted ticket date per welder and process, built in one pass. */
export function buildLastUse(tickets: readonly Ticket[]): Map<string, DateKey> {
  const skip = supersededIds(tickets);
  const out = new Map<string, DateKey>();
  for (const t of tickets) {
    if (skip.has(t.id)) continue;
    const k = useKey(t.welderId, t.process);
    const prev = out.get(k);
    if (prev === undefined || t.date > prev) out.set(k, t.date);
  }
  return out;
}

export function processContinuity(
  q: Qualification,
  lastUse: ReadonlyMap<string, DateKey>,
  settings: Settings,
  today: DateKey,
): ProcessContinuity {
  const ticketDate = lastUse.get(useKey(q.welderId, q.process));
  const last = ticketDate ?? q.qualifiedOn;
  const lapseDate = addDays(last, settings.windowDays);
  const daysLeft = daysBetween(today, lapseDate);
  return {
    qualification: q,
    lastUse: last,
    lastUseFrom: ticketDate === undefined ? 'qualification' : 'ticket',
    lapseDate,
    daysLeft,
    status: classify(daysLeft, settings.leadDays),
    remaining: Math.max(0, Math.min(1, daysLeft / settings.windowDays)),
  };
}

export function welderContinuity(
  welder: Welder,
  quals: readonly Qualification[],
  lastUse: ReadonlyMap<string, DateKey>,
  settings: Settings,
  today: DateKey,
): WelderContinuity {
  const processes = quals
    .filter((q) => q.welderId === welder.id)
    .map((q) => processContinuity(q, lastUse, settings, today))
    .sort(
      (a, b) =>
        a.daysLeft - b.daysLeft || a.qualification.process.localeCompare(b.qualification.process),
    );
  const worst = processes[0];
  return {
    welder,
    processes,
    worstDaysLeft: worst ? worst.daysLeft : null,
    worstStatus: worst ? worst.status : null,
  };
}

/** The home board: welders with the soonest lapse first; welders with no qualified process last. */
export function continuityBoard(
  welders: readonly Welder[],
  quals: readonly Qualification[],
  tickets: readonly Ticket[],
  settings: Settings,
  today: DateKey,
): WelderContinuity[] {
  const lastUse = buildLastUse(tickets);
  return welders
    .map((w) => welderContinuity(w, quals, lastUse, settings, today))
    .sort(
      (a, b) =>
        (a.worstDaysLeft ?? Infinity) - (b.worstDaysLeft ?? Infinity) ||
        a.welder.stamp.localeCompare(b.welder.stamp),
    );
}

export type ContinuityFilter = 'all' | ContinuityStatus;

/**
 * Narrows the home board to processes with one status. Rows keep only matching processes, welders with no match are
 * dropped, and each kept row's worst status/days are recomputed from its remaining processes. Order is preserved.
 */
export function filterContinuityBoard(
  board: readonly WelderContinuity[],
  filter: ContinuityFilter = 'all',
): WelderContinuity[] {
  if (filter === 'all') return [...board];
  return board
    .map((w) => {
      const processes = w.processes.filter((p) => p.status === filter);
      const worst = processes[0];
      return {
        ...w,
        processes,
        worstDaysLeft: worst ? worst.daysLeft : null,
        worstStatus: worst ? worst.status : null,
      };
    })
    .filter((w) => w.processes.length > 0);
}

export interface BoardCounts {
  readonly lapsed: number;
  readonly dueSoon: number;
  readonly ok: number;
}

export function boardCounts(board: readonly WelderContinuity[]): BoardCounts {
  const all = board.flatMap((w) => w.processes);
  return {
    lapsed: all.filter((p) => p.status === 'lapsed').length,
    dueSoon: all.filter((p) => p.status === 'dueSoon').length,
    ok: all.filter((p) => p.status === 'ok').length,
  };
}

/** Chip text such as "GMAW · 142 d left" or "SMAW · LAPSED". */
export function chipText(p: ProcessContinuity): string {
  const name = p.qualification.process;
  return p.status === 'lapsed' ? `${name} · LAPSED` : `${name} · ${p.daysLeft} d left`;
}

/** Full sentence for screen readers and detail rows. */
export function describeContinuity(p: ProcessContinuity): string {
  const name = PROCESS_LABELS[p.qualification.process];
  const from = p.lastUseFrom === 'ticket' ? 'last logged use' : 'qualified on';
  const base = `${name}: ${STATUS_WORDS[p.status]}. ${from} ${p.lastUse}, window ends ${p.lapseDate}`;
  if (p.daysLeft < 0)
    return `${base}, lapsed ${-p.daysLeft} day${p.daysLeft === -1 ? '' : 's'} ago.`;
  return `${base}, ${p.daysLeft} day${p.daysLeft === 1 ? '' : 's'} left.`;
}

export interface TicketStats {
  readonly total: number;
  readonly accepted: number;
  readonly rejected: number;
  /** Whole percent of counted tickets accepted, or null with no tickets. */
  readonly acceptPercent: number | null;
  readonly rejectPercent: number | null;
}

/** Statistics over counted tickets only (corrected originals are excluded). */
export function ticketStats(tickets: readonly Ticket[]): TicketStats {
  const skip = supersededIds(tickets);
  const counted = tickets.filter((t) => !skip.has(t.id));
  const accepted = counted.filter((t) => t.result === 'ACCEPT').length;
  const total = counted.length;
  const rejected = total - accepted;
  return {
    total,
    accepted,
    rejected,
    acceptPercent: total === 0 ? null : Math.round((accepted * 100) / total),
    rejectPercent: total === 0 ? null : Math.round((rejected * 100) / total),
  };
}

export function sortTickets(tickets: readonly Ticket[]): Ticket[] {
  return [...tickets].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.loggedAt.localeCompare(a.loggedAt) ||
      b.id.localeCompare(a.id),
  );
}
