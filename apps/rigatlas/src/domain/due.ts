/**
 * "Whichever comes first" due logic. Each owner-set interval (months, distance, hours) is counted
 * from the component's most recent service; the component's status is the most urgent of them.
 */
import {
  addMonths, currentMeter, daysBetween, DUE_SOON_DAYS, DUE_SOON_FRACTION, formatWhole,
  HOUR_METER_LABELS, meterObservations,
  type DateKey, type MeterReading, type Rig, type RigComponent, type ServiceEntry,
} from './rig.ts';

export type DueStatus = 'overdue' | 'soon' | 'ok' | 'unscheduled';
export type Dimension = 'time' | 'distance' | 'hours';

export interface DueLine {
  readonly dimension: Dimension;
  readonly status: DueStatus;
  /** Due date (time) or due meter value (distance/hours); null when no baseline. */
  readonly dueAt: DateKey | number | null;
  /** Days (time) or meter units (distance/hours) left; negative when past due. */
  readonly remaining: number | null;
  /** Remaining as a fraction of the interval, for "which comes first" ordering. */
  readonly fraction: number | null;
  readonly text: string;
}

export interface ComponentSummary {
  readonly component: RigComponent;
  readonly last: ServiceEntry | null;
  readonly lines: readonly DueLine[];
  readonly status: DueStatus;
  /** The interval that comes due first, or null when nothing is scheduled. */
  readonly trigger: DueLine | null;
  readonly entryCount: number;
  readonly spentMinor: number;
}

export const STATUS_ORDER: Readonly<Record<DueStatus, number>> = { overdue: 0, soon: 1, ok: 2, unscheduled: 3 };
const AVG_DAYS_PER_MONTH = 30.4375;

export function sortEntries(entries: readonly ServiceEntry[]): ServiceEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function lastService(componentId: string, entries: readonly ServiceEntry[]): ServiceEntry | null {
  return sortEntries(entries.filter((e) => e.componentId === componentId))[0] ?? null;
}

function meterStatus(remaining: number, interval: number): DueStatus {
  if (remaining < 0) return 'overdue';
  if (remaining <= Math.max(1, Math.ceil(interval * DUE_SOON_FRACTION))) return 'soon';
  return 'ok';
}

export function dateStatus(due: DateKey, today: DateKey): DueStatus {
  const days = daysBetween(today, due);
  if (days < 0) return 'overdue';
  if (days <= DUE_SOON_DAYS) return 'soon';
  return 'ok';
}

function unscheduledLine(dimension: Dimension, text: string): DueLine {
  return { dimension, status: 'unscheduled', dueAt: null, remaining: null, fraction: null, text };
}

export function timeLine(intervalMonths: number, last: ServiceEntry | null, today: DateKey): DueLine {
  if (!last) return unscheduledLine('time', `Every ${intervalMonths} mo · log a service to start counting`);
  const due = addMonths(last.date, intervalMonths);
  const days = daysBetween(today, due);
  const status = dateStatus(due, today);
  const text = days < 0
    ? `${due} · overdue by ${-days} day${days === -1 ? '' : 's'}`
    : days === 0 ? `${due} · due today` : `${due} · in ${days} day${days === 1 ? '' : 's'}`;
  return { dimension: 'time', status, dueAt: due, remaining: days, fraction: days / (intervalMonths * AVG_DAYS_PER_MONTH), text };
}

export function meterLine(
  dimension: 'distance' | 'hours',
  interval: number,
  lastValue: number | null,
  current: number | null,
  unitLabel: string,
  hasService: boolean,
): DueLine {
  const every = `Every ${formatWhole(interval)} ${unitLabel}`;
  if (!hasService) return unscheduledLine(dimension, `${every} · log a service to start counting`);
  if (lastValue === null) {
    return unscheduledLine(dimension, `${every} · last service has no ${dimension === 'distance' ? 'odometer' : 'hour meter'} reading`);
  }
  const dueAt = lastValue + interval;
  const remaining = dueAt - (current ?? lastValue);
  const text = remaining < 0
    ? `At ${formatWhole(dueAt)} ${unitLabel} · ${formatWhole(-remaining)} ${unitLabel} past due`
    : remaining === 0 ? `At ${formatWhole(dueAt)} ${unitLabel} · due now`
      : `At ${formatWhole(dueAt)} ${unitLabel} · ${formatWhole(remaining)} ${unitLabel} to go`;
  return { dimension, status: meterStatus(remaining, interval), dueAt, remaining, fraction: remaining / interval, text };
}

function pickTrigger(lines: readonly DueLine[]): DueLine | null {
  const scheduled = lines.filter((l) => l.status !== 'unscheduled');
  if (!scheduled.length) return null;
  return [...scheduled].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || (a.fraction ?? 0) - (b.fraction ?? 0))[0] ?? null;
}

export interface MeterNow {
  readonly odometer: number | null;
  readonly generator: number | null;
  readonly engine: number | null;
}

export function currentMeters(
  rig: Rig, readings: readonly MeterReading[], components: readonly RigComponent[], entries: readonly ServiceEntry[],
): MeterNow {
  const now = (m: 'odometer' | 'generator' | 'engine') =>
    currentMeter(meterObservations(rig.id, m, readings, components, entries))?.value ?? null;
  return { odometer: now('odometer'), generator: now('generator'), engine: now('engine') };
}

export function summarizeComponent(
  rig: Rig, component: RigComponent, entries: readonly ServiceEntry[], meters: MeterNow, today: DateKey,
): ComponentSummary {
  const own = entries.filter((e) => e.componentId === component.id);
  const last = lastService(component.id, own);
  const lines: DueLine[] = [];
  if (component.intervalMonths !== null) lines.push(timeLine(component.intervalMonths, last, today));
  if (component.intervalDistance !== null) {
    lines.push(meterLine('distance', component.intervalDistance, last?.odometer ?? null, meters.odometer, rig.distanceUnit, Boolean(last)));
  }
  if (component.intervalHours !== null) {
    const hourLabel = component.hourMeter === 'generator' ? 'gen hrs' : 'eng hrs';
    lines.push(meterLine('hours', component.intervalHours, last?.hours ?? null, meters[component.hourMeter], hourLabel, Boolean(last)));
  }
  const trigger = pickTrigger(lines);
  return {
    component,
    last,
    lines,
    status: trigger?.status ?? 'unscheduled',
    trigger,
    entryCount: own.length,
    spentMinor: own.reduce((sum, e) => sum + (e.costMinor ?? 0), 0),
  };
}

export function summarizeRig(
  rig: Rig,
  components: readonly RigComponent[],
  entries: readonly ServiceEntry[],
  readings: readonly MeterReading[],
  today: DateKey,
): ComponentSummary[] {
  const own = components.filter((c) => c.rigId === rig.id);
  const meters = currentMeters(rig, readings, own, entries);
  return own
    .map((c) => summarizeComponent(rig, c, entries, meters, today))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
      || (a.trigger?.fraction ?? Infinity) - (b.trigger?.fraction ?? Infinity)
      || a.component.name.localeCompare(b.component.name));
}

export function describePlan(component: RigComponent, unit: string): string {
  const parts: string[] = [];
  if (component.intervalMonths !== null) parts.push(`${component.intervalMonths} months`);
  if (component.intervalDistance !== null) parts.push(`${formatWhole(component.intervalDistance)} ${unit}`);
  if (component.intervalHours !== null) parts.push(`${formatWhole(component.intervalHours)} ${HOUR_METER_LABELS[component.hourMeter].toLowerCase()}`);
  if (!parts.length) return 'No interval set';
  return parts.length === 1 ? `Every ${parts[0]} (your setting)` : `Every ${parts.join(' or ')}, whichever comes first (your settings)`;
}

export const DIMENSION_LABELS: Readonly<Record<Dimension, string>> = { time: 'By date', distance: 'By distance', hours: 'By hours' };

export function headline(summary: ComponentSummary): string {
  return summary.trigger?.text ?? summary.lines[0]?.text ?? 'No interval set';
}
