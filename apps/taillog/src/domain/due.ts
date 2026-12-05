/**
 * Due maths. Each item is due by hours, by calendar months, or both: whichever limit comes first binds.
 *
 *   next hours = last-done tach + interval hours
 *   next date  = last-done date + interval months, moved to the last day of that month when "end of month" is on
 *
 * Status is "remaining, not elapsed": overdue when a limit is past, due soon when a limit is within the
 * owner's lead thresholds (inclusive), otherwise OK. Thresholds and intervals are the owner's own values.
 */
import { addMonths, daysBetween, endOfMonth, type DateKey } from './dates.ts';
import { formatTenths } from './hours.ts';
import type { Aircraft, MaintItem } from './types.ts';

export type LimitKind = 'hours' | 'date';
export type LimitStatus = 'overdue' | 'soon' | 'ok';
export type DueStatus = LimitStatus | 'unset';

export interface HoursLimit {
  readonly kind: 'hours';
  readonly dueTenths: number;
  readonly remainingTenths: number;
  readonly status: LimitStatus;
}

export interface DateLimit {
  readonly kind: 'date';
  readonly dueDate: DateKey;
  readonly remainingDays: number;
  readonly status: LimitStatus;
}

export interface ItemDue {
  readonly item: MaintItem;
  readonly hours: HoursLimit | null;
  readonly date: DateLimit | null;
  readonly status: DueStatus;
  /** The limit that comes first, or null when nothing can be computed. */
  readonly binding: LimitKind | null;
  /** Remaining divided by the lead threshold for the binding limit; smaller is more urgent. */
  readonly urgency: number | null;
  /** True when the item has no interval at all. */
  readonly noInterval: boolean;
  /** Intervals that are set but cannot be computed yet because the last-done value is missing. */
  readonly needsLastDone: readonly LimitKind[];
}

export interface Leads {
  readonly leadTenths: number;
  readonly leadDays: number;
}

export const STATUS_ORDER: Readonly<Record<DueStatus, number>> = { overdue: 0, soon: 1, ok: 2, unset: 3 };

export function leadsOf(aircraft: Pick<Aircraft, 'leadTenths' | 'leadDays'>): Leads {
  return { leadTenths: aircraft.leadTenths, leadDays: aircraft.leadDays };
}

function limitStatus(remaining: number, lead: number): LimitStatus {
  if (remaining < 0) return 'overdue';
  return remaining <= lead ? 'soon' : 'ok';
}

/** The calendar due date for a last-done date. */
export function nextDueDate(lastDone: DateKey, months: number, endOfMonthRule: boolean): DateKey {
  const moved = addMonths(lastDone, months);
  return endOfMonthRule ? endOfMonth(moved) : moved;
}

function hoursLimit(item: MaintItem, tach: number, leads: Leads): HoursLimit | null {
  if (item.intervalTenths === null || item.lastDoneTenths === null) return null;
  const dueTenths = item.lastDoneTenths + item.intervalTenths;
  const remainingTenths = dueTenths - tach;
  return { kind: 'hours', dueTenths, remainingTenths, status: limitStatus(remainingTenths, leads.leadTenths) };
}

function dateLimit(item: MaintItem, today: DateKey, leads: Leads): DateLimit | null {
  if (item.intervalMonths === null || item.lastDoneDate === null) return null;
  const dueDate = nextDueDate(item.lastDoneDate, item.intervalMonths, item.endOfMonth);
  const remainingDays = daysBetween(today, dueDate);
  return { kind: 'date', dueDate, remainingDays, status: limitStatus(remainingDays, leads.leadDays) };
}

const norm = (remaining: number, lead: number): number => remaining / Math.max(lead, 1);

export function computeDue(item: MaintItem, tachTenths: number, today: DateKey, leads: Leads): ItemDue {
  const hours = hoursLimit(item, tachTenths, leads);
  const date = dateLimit(item, today, leads);
  const needsLastDone: LimitKind[] = [];
  if (item.intervalTenths !== null && hours === null) needsLastDone.push('hours');
  if (item.intervalMonths !== null && date === null) needsLastDone.push('date');
  const noInterval = item.intervalTenths === null && item.intervalMonths === null;
  const hUrgency = hours ? norm(hours.remainingTenths, leads.leadTenths) : null;
  const dUrgency = date ? norm(date.remainingDays, leads.leadDays) : null;

  let binding: LimitKind | null = null;
  if (hours && date) {
    const rank = STATUS_ORDER[hours.status] - STATUS_ORDER[date.status];
    binding = rank !== 0 ? (rank < 0 ? 'hours' : 'date') : (hUrgency ?? 0) <= (dUrgency ?? 0) ? 'hours' : 'date';
  } else if (hours) binding = 'hours';
  else if (date) binding = 'date';

  const bound = binding === 'hours' ? hours : binding === 'date' ? date : null;
  return {
    item, hours, date,
    status: bound ? bound.status : 'unset',
    binding,
    urgency: binding === 'hours' ? hUrgency : binding === 'date' ? dUrgency : null,
    noInterval,
    needsLastDone,
  };
}

/** Most urgent first: overdue, due soon, OK, then items that cannot be computed yet. Ties fall back to the name. */
export function rankDue(dues: readonly ItemDue[]): ItemDue[] {
  return [...dues].sort((a, b) =>
    STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    || (a.urgency ?? Infinity) - (b.urgency ?? Infinity)
    || a.item.name.localeCompare(b.item.name));
}

export function dueForAircraft(aircraft: Aircraft, items: readonly MaintItem[], today: DateKey): ItemDue[] {
  const leads = leadsOf(aircraft);
  return rankDue(items.filter((i) => i.aircraftId === aircraft.id).map((i) => computeDue(i, aircraft.tachTenths, today, leads)));
}

// ───────────────────────── Wording ─────────────────────────

export const STATUS_WORD: Readonly<Record<DueStatus, string>> = {
  overdue: 'OVERDUE',
  soon: 'DUE SOON',
  ok: 'OK',
  unset: 'NOT SET',
};

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "12.4 hr left", "0.0 hr left" or "2.1 hr over". */
export function hoursText(limit: HoursLimit): string {
  return limit.remainingTenths >= 0
    ? `${formatTenths(limit.remainingTenths)} hr left`
    : `${formatTenths(-limit.remainingTenths)} hr over`;
}

/** "38 days left", "Due today" or "5 days over". */
export function daysText(limit: DateLimit): string {
  const d = limit.remainingDays;
  if (d === 0) return 'Due today';
  return d > 0 ? `${plural(d, 'day', 'days')} left` : `${plural(-d, 'day', 'days')} over`;
}

export function limitText(limit: HoursLimit | DateLimit): string {
  return limit.kind === 'hours' ? hoursText(limit) : daysText(limit);
}

/** The binding limit first, then the other one. Empty when nothing can be computed. */
export function dueLines(due: ItemDue): string[] {
  const first = due.binding === 'hours' ? due.hours : due.date;
  const second = due.binding === 'hours' ? due.date : due.hours;
  return [first, second].filter((l): l is HoursLimit | DateLimit => l !== null).map(limitText);
}

/** One sentence for the row when no limit can be computed. */
export function unsetText(due: ItemDue): string {
  if (due.noInterval) return "Set an interval to see when it's due";
  if (due.needsLastDone.length === 2) return 'Add when it was last done to see when it is due';
  return due.needsLastDone.includes('hours') ? 'Add the tach at last done to track hours' : 'Add the date last done to track the calendar';
}

/** Where the item falls due: "at 1,284.5 hr" and/or "on 2027-03-31". */
export function dueWhen(due: ItemDue): string {
  const parts: string[] = [];
  if (due.hours) parts.push(`at ${formatTenths(due.hours.dueTenths)} hr`);
  if (due.date) parts.push(`on ${due.date.dueDate}`);
  return parts.join(' · ');
}

export function dueSpoken(due: ItemDue): string {
  if (due.binding === null) return `${due.item.name}. ${unsetText(due)}.`;
  const limit = due.binding === 'hours' ? 'hours' : 'calendar';
  return `${due.item.name}. ${STATUS_WORD[due.status].toLowerCase()}. ${dueLines(due).join(', ')}. ${limit} limit comes first. Due ${dueWhen(due)}.`;
}

/** The working behind each computed limit, so the owner can audit it by hand. */
export function dueFormulas(due: ItemDue): string[] {
  const out: string[] = [];
  const i = due.item;
  if (due.hours && i.lastDoneTenths !== null && i.intervalTenths !== null) {
    out.push(`Next hours = last done ${formatTenths(i.lastDoneTenths)} hr + interval ${formatTenths(i.intervalTenths)} hr = ${formatTenths(due.hours.dueTenths)} hr`);
  }
  if (due.date && i.lastDoneDate !== null && i.intervalMonths !== null) {
    const unit = i.intervalMonths === 1 ? 'month' : 'months';
    const eom = i.endOfMonth ? `, moved to the end of that month` : '';
    out.push(`Next date = ${i.lastDoneDate} + ${i.intervalMonths} ${unit}${eom} = ${due.date.dueDate}`);
  }
  return out;
}
