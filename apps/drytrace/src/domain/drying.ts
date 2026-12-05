/**
 * Drying logic: point status against the user's own goal, sparkline series, equipment days and closing a job.
 * Pure functions only. Arithmetic is on integer tenths and whole days; each result has a formula string so the
 * user can audit it.
 */
import { daysBetween, type DateKey } from './dates.ts';
import {
  EQUIPMENT_KINDS, EQUIPMENT_LABELS, formatTenths, makeJob, makeReading,
  type Equipment, type EquipmentKind, type Job, type Point, type Reading, type Room,
} from './model.ts';

export type PointStatus = 'atGoal' | 'drying' | 'notRead' | 'noGoal';
export type Trend = 'falling' | 'rising' | 'flat' | 'none';

/** Status is always shown as these words, never by colour alone. */
export const STATUS_WORD: Readonly<Record<PointStatus, string>> = {
  atGoal: 'AT GOAL',
  drying: 'DRYING',
  notRead: 'NOT READ TODAY',
  noGoal: 'NO GOAL SET',
};

export const TREND_WORD: Readonly<Record<Trend, string>> = {
  falling: 'falling',
  rising: 'rising',
  flat: 'flat',
  none: 'no trend yet',
};

const byDate = (a: Reading, b: Reading): number => a.date.localeCompare(b.date);

export interface PointSummary {
  readonly point: Point;
  /** Oldest first. */
  readonly readings: readonly Reading[];
  readonly latest: Reading | null;
  readonly status: PointStatus;
  readonly trend: Trend;
  /** Tenths above the goal in the latest reading, or 0 at or below goal, or null with no reading or goal. */
  readonly aboveGoalTenths: number | null;
}

export function trendOf(readings: readonly Reading[]): Trend {
  if (readings.length < 2) return 'none';
  const sorted = [...readings].sort(byDate);
  const last = sorted[sorted.length - 1];
  const before = sorted[sorted.length - 2];
  if (!last || !before) return 'none';
  return last.tenths < before.tenths ? 'falling' : last.tenths > before.tenths ? 'rising' : 'flat';
}

/**
 * AT GOAL when the latest reading is at or below the goal (dry points are often dropped from daily reading, so a
 * reading from an earlier day still counts). Otherwise DRYING when read today, else NOT READ TODAY.
 */
export function pointStatus(point: Point, latest: Reading | null, today: DateKey): PointStatus {
  if (point.goalTenths === null) return 'noGoal';
  if (latest && latest.tenths <= point.goalTenths) return 'atGoal';
  return latest && latest.date === today ? 'drying' : 'notRead';
}

export function summarizePoint(point: Point, allReadings: readonly Reading[], today: DateKey): PointSummary {
  const readings = allReadings.filter((r) => r.pointId === point.id).sort(byDate);
  const latest = readings[readings.length - 1] ?? null;
  const aboveGoalTenths = latest && point.goalTenths !== null ? Math.max(0, latest.tenths - point.goalTenths) : null;
  return { point, readings, latest, status: pointStatus(point, latest, today), trend: trendOf(readings), aboveGoalTenths };
}

export function aboveGoalFormula(s: PointSummary): string | null {
  const { point, latest } = s;
  if (!latest || point.goalTenths === null) return null;
  const diff = latest.tenths - point.goalTenths;
  if (diff <= 0) return `${formatTenths(latest.tenths)} is at or below the goal of ${formatTenths(point.goalTenths)} ${point.mode}`;
  return `latest − goal = ${formatTenths(latest.tenths)} − ${formatTenths(point.goalTenths)} = ${formatTenths(diff)} ${point.mode} above goal`;
}

export function describePoint(s: PointSummary): string {
  const { point, latest } = s;
  const where = point.location ? `${point.material}, ${point.location}` : point.material;
  const reading = latest ? `Latest ${formatTenths(latest.tenths)} ${point.mode} on ${latest.date}` : 'No readings yet';
  const goal = point.goalTenths === null ? 'no goal set' : `goal ${formatTenths(point.goalTenths)}`;
  return `${where}. ${reading}, ${goal}. ${STATUS_WORD[s.status]}. Trend ${TREND_WORD[s.trend]}.`;
}

// ───────────────────────── Sparkline ─────────────────────────

export interface Spark {
  /** Bar heights as 0–1 fractions of the chart height, oldest first. */
  readonly bars: readonly number[];
  /** Goal line height as a 0–1 fraction, or null with no goal. */
  readonly goal: number | null;
}

/** The last `maxBars` readings of one point, scaled to the larger of the goal and the highest reading. */
export function sparkline(readings: readonly Reading[], goalTenths: number | null, maxBars = 10): Spark {
  const recent = [...readings].sort(byDate).slice(-maxBars);
  const scale = Math.max(1, goalTenths ?? 0, ...recent.map((r) => r.tenths));
  return { bars: recent.map((r) => r.tenths / scale), goal: goalTenths === null ? null : goalTenths / scale };
}

// ───────────────────────── Equipment days ─────────────────────────

/** Inclusive count: removed − placed + 1, or today − placed + 1 while still on site. Never negative. */
export function equipmentDays(e: Equipment, today: DateKey): number {
  const end = e.removedOn ?? today;
  return Math.max(0, daysBetween(e.placedOn, end) + 1);
}

export function equipmentFormula(e: Equipment, today: DateKey): string {
  const end = e.removedOn ?? today;
  const diff = daysBetween(e.placedOn, end);
  const endName = e.removedOn ? 'removed' : 'today';
  if (diff < 0) return `placed ${e.placedOn} is after ${endName}: 0 days so far`;
  return `(${endName} ${end} − placed ${e.placedOn}) + 1 = ${diff} + 1 = ${diff + 1} days`;
}

export interface EquipmentTotal {
  readonly kind: EquipmentKind;
  readonly units: number;
  readonly days: number;
}

export function equipmentTotals(items: readonly Equipment[], today: DateKey): readonly EquipmentTotal[] {
  return EQUIPMENT_KINDS
    .map((kind) => {
      const of = items.filter((e) => e.kind === kind);
      return { kind, units: of.length, days: of.reduce((sum, e) => sum + equipmentDays(e, today), 0) };
    })
    .filter((t) => t.units > 0);
}

export function describeEquipment(e: Equipment, today: DateKey, roomName: string | null): string {
  const days = equipmentDays(e, today);
  const where = roomName ? ` in ${roomName}` : '';
  const state = e.removedOn ? `removed ${e.removedOn}` : 'still on site';
  const name = e.label ? `${EQUIPMENT_LABELS[e.kind]} ${e.label}` : EQUIPMENT_LABELS[e.kind];
  return `${name}${where}, placed ${e.placedOn}, ${state}, ${days} ${days === 1 ? 'day' : 'days'}.`;
}

// ───────────────────────── Job and room summaries ─────────────────────────

export interface RoomSummary {
  readonly room: Room;
  readonly points: readonly PointSummary[];
}

export interface JobSummary {
  readonly job: Job;
  readonly rooms: readonly RoomSummary[];
  readonly equipment: readonly Equipment[];
  readonly pointCount: number;
  readonly atGoal: number;
  readonly notReadToday: number;
  /** Points not at goal: drying, not read today, or without a goal. */
  readonly aboveGoal: number;
  /** Days since the loss date (0 on the day itself), measured to the close date for a closed job. */
  readonly daysSinceLoss: number;
  /** Drying day number: the first reading date is day 1. Null until a reading exists. */
  readonly dryingDay: number | null;
  readonly equipmentOnSite: number;
}

export function summarizeJob(
  job: Job, rooms: readonly Room[], points: readonly Point[], readings: readonly Reading[],
  equipment: readonly Equipment[], today: DateKey,
): JobSummary {
  const jobPoints = points.filter((p) => p.jobId === job.id);
  const jobReadings = readings.filter((r) => r.jobId === job.id);
  const roomSummaries = rooms
    .filter((r) => r.jobId === job.id)
    .sort((a, b) => a.position - b.position)
    .map((room) => ({
      room,
      points: jobPoints.filter((p) => p.roomId === room.id).sort((a, b) => a.position - b.position)
        .map((p) => summarizePoint(p, jobReadings, today)),
    }));
  const all = roomSummaries.flatMap((r) => r.points);
  const atGoal = all.filter((s) => s.status === 'atGoal').length;
  const reference = job.closedOn ?? today;
  const first = jobReadings.reduce<DateKey | null>((min, r) => (min === null || r.date < min ? r.date : min), null);
  const jobEquipment = equipment.filter((e) => e.jobId === job.id);
  return {
    job, rooms: roomSummaries, equipment: jobEquipment, pointCount: all.length, atGoal,
    notReadToday: all.filter((s) => s.status === 'notRead').length,
    aboveGoal: all.length - atGoal,
    daysSinceLoss: Math.max(0, daysBetween(job.lossDate, reference)),
    dryingDay: first === null ? null : Math.max(1, daysBetween(first, reference) + 1),
    equipmentOnSite: jobEquipment.filter((e) => e.removedOn === null).length,
  };
}

/** Active jobs first (those still above goal first, then newest loss), then closed jobs (newest close first). */
export function summarizeJobs(
  jobs: readonly Job[], rooms: readonly Room[], points: readonly Point[], readings: readonly Reading[],
  equipment: readonly Equipment[], today: DateKey,
): readonly JobSummary[] {
  const all = jobs.map((j) => summarizeJob(j, rooms, points, readings, equipment, today));
  const active = all.filter((s) => s.job.closedOn === null)
    .sort((a, b) => Number(b.aboveGoal > 0) - Number(a.aboveGoal > 0) || b.job.lossDate.localeCompare(a.job.lossDate));
  const closed = all.filter((s) => s.job.closedOn !== null)
    .sort((a, b) => (b.job.closedOn ?? '').localeCompare(a.job.closedOn ?? ''));
  return [...active, ...closed];
}

export function describeProgress(s: JobSummary): string {
  if (s.pointCount === 0) return 'No moisture points yet';
  return `${s.atGoal} of ${s.pointCount} ${s.pointCount === 1 ? 'point' : 'points'} at goal`;
}

export function describeDay(s: JobSummary): string {
  const loss = s.daysSinceLoss === 0 ? 'Loss today' : `Loss ${s.daysSinceLoss} ${s.daysSinceLoss === 1 ? 'day' : 'days'} ago`;
  return s.dryingDay === null ? `${loss}. Drying not started` : `${loss}. Drying day ${s.dryingDay}`;
}

/** Points in walk order: rooms by position, then points by position. */
export function orderedPoints(summary: JobSummary): readonly Point[] {
  return summary.rooms.flatMap((r) => r.points.map((p) => p.point));
}

// ───────────────────────── Readings and closing ─────────────────────────

export interface ReadingInput {
  readonly jobId: string;
  readonly pointId: string;
  readonly date: DateKey;
  readonly tenths: number;
}

/**
 * One reading per point per day. Re-entering a day's value never overwrites silently: the reading keeps its
 * first value in `originalTenths` and gets an `editedAt` time.
 */
export function recordReading(
  existing: readonly Reading[], input: ReadingInput, today: DateKey, nowIso: string, newReadingId: string,
): Reading {
  if (daysBetween(today, input.date) > 0) throw new RangeError('A reading cannot be dated in the future');
  const same = existing.find((r) => r.pointId === input.pointId && r.date === input.date);
  if (!same) {
    return makeReading({
      id: newReadingId, jobId: input.jobId, pointId: input.pointId, date: input.date, tenths: input.tenths,
      recordedAt: nowIso, editedAt: null, originalTenths: null,
    });
  }
  if (same.tenths === input.tenths) return same;
  return makeReading({ ...same, tenths: input.tenths, editedAt: nowIso, originalTenths: same.originalTenths ?? same.tenths });
}

/** Closing with points above goal needs `early: true`, which the UI sets only after the user confirms. */
export function closeJob(summary: JobSummary, today: DateKey, early: boolean): Job {
  if (summary.job.closedOn !== null) throw new RangeError('This job is already closed');
  if (summary.aboveGoal > 0 && !early) throw new RangeError('Some points are not at goal. Confirm closing early to continue');
  if (daysBetween(summary.job.lossDate, today) < 0) throw new RangeError('A job cannot close before the loss date');
  return makeJob({ ...summary.job, closedOn: today, closedEarly: summary.aboveGoal > 0 });
}

export function reopenJob(job: Job): Job {
  return makeJob({ ...job, closedOn: null, closedEarly: false });
}

/** Distinct reading dates for a job, oldest first, with their drying day numbers (first date is day 1). */
export function readingDays(readings: readonly Reading[], jobId: string): readonly { readonly date: DateKey; readonly day: number }[] {
  const dates = [...new Set(readings.filter((r) => r.jobId === jobId).map((r) => r.date))].sort();
  const first = dates[0];
  return dates.map((date) => ({ date, day: first ? daysBetween(first, date) + 1 : 1 }));
}
