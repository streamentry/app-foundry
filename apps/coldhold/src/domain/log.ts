import type { ChecklistItem, ChecklistTick } from './checklist.ts';
import { dateKey, formatClock, type DateKey } from './dates.ts';
import { tEn, type TFn } from './messages.ts';
import { compareNewestFirst, isOut, READING_STATUS_KEYS, type Reading } from './readings.ts';
import { formatTemp, type TempScale } from './temperature.ts';
import { describeLimits, type HoldUnit } from './units.ts';

export interface DayGroup {
  readonly date: DateKey;
  readonly readings: readonly Reading[];
  readonly ticks: readonly ChecklistTick[];
  readonly outCount: number;
}

/** Groups readings and checklist ticks by device-local date, newest day first and newest reading first. */
export function groupByDay(readings: readonly Reading[], ticks: readonly ChecklistTick[] = []): DayGroup[] {
  const days = new Map<DateKey, { readings: Reading[]; ticks: ChecklistTick[] }>();
  const slot = (date: DateKey) => {
    const existing = days.get(date);
    if (existing) return existing;
    const created = { readings: [], ticks: [] };
    days.set(date, created);
    return created;
  };
  for (const r of readings) slot(dateKey(new Date(r.takenAt))).readings.push(r);
  for (const t of ticks) slot(t.date).ticks.push(t);
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, v]) => ({
      date,
      readings: [...v.readings].sort(compareNewestFirst),
      ticks: [...v.ticks].sort((a, b) => a.doneAt - b.doneAt),
      outCount: v.readings.filter((r) => isOut(r.status)).length,
    }));
}

/** For each out-of-range reading id, the first later reading that was logged as its recheck. */
export function recheckIndex(readings: readonly Reading[]): Map<string, Reading> {
  const index = new Map<string, Reading>();
  const ordered = [...readings].sort((a, b) => a.takenAt - b.takenAt);
  for (const r of ordered) {
    if (r.recheckOf && !index.has(r.recheckOf)) index.set(r.recheckOf, r);
  }
  return index;
}

export interface SummaryInput {
  readonly from: DateKey;
  readonly to: DateKey;
  readonly units: readonly HoldUnit[];
  readonly readings: readonly Reading[];
  /** Rechecks logged after the range, so its last readings are not reported as unchecked. */
  readonly linked?: readonly Reading[];
  readonly ticks: readonly ChecklistTick[];
  readonly items: readonly ChecklistItem[];
  readonly scale: TempScale;
  /** Translator for the report words; English when omitted. Numbers and dates keep the stored format. */
  readonly t?: TFn;
}

function readingLines(r: Reading, input: SummaryInput, recheck: Reading | undefined, t: TFn): string[] {
  const unit = input.units.find((u) => u.id === r.unitId);
  const fmt = (tenths: number) => formatTemp(tenths, input.scale);
  const limits = describeLimits({ minTenths: r.bandMin, maxTenths: r.bandMax }, fmt, t);
  const out = isOut(r.status);
  const head = `  ${formatClock(r.takenAt)}  ${unit?.name ?? t('log.unitRemoved')}  ${fmt(r.tenths)}  ${t(READING_STATUS_KEYS[r.status])}  ${r.initials}`;
  const lines = [out ? `${head}  (${limits})` : head];
  if (out) lines.push(`      ${r.action}`);
  if (r.note) lines.push(`      ${r.note}`);
  if (out) {
    lines.push(recheck
      ? `      ${t('log.rechecked', { time: formatClock(recheck.takenAt), temp: fmt(recheck.tenths) })}`
      : `      ${t('log.noRecheck')}`);
  }
  return lines;
}

/** Plain-text summary of a date range for the share sheet. It lists what was entered; it makes no compliance claim. */
export function buildTextSummary(input: SummaryInput): string {
  const t = input.t ?? tEn;
  const inRange = (key: DateKey) => key >= input.from && key <= input.to;
  const readings = input.readings.filter((r) => inRange(dateKey(new Date(r.takenAt))));
  const ticks = input.ticks.filter((tick) => inRange(tick.date));
  const recheck = recheckIndex([...input.readings, ...(input.linked ?? [])]);
  const itemName = new Map(input.items.map((i) => [i.id, i.name]));
  const lines = [
    t('summary.title', { from: input.from, to: input.to }),
    t('report.foot'),
  ];
  for (const day of groupByDay(readings, ticks).reverse()) {
    lines.push('', day.date);
    for (const r of [...day.readings].reverse()) lines.push(...readingLines(r, input, recheck.get(r.id), t));
    for (const tick of day.ticks) {
      const task = `✓ ${itemName.get(tick.itemId) ?? t('summary.taskRemoved')}`;
      lines.push(`  ${formatClock(tick.doneAt)}  ${task}  ${tick.initials}`);
    }
  }
  const out = readings.filter((r) => isOut(r.status));
  const open = out.filter((r) => !recheck.has(r.id));
  lines.push('', `${t('history.readings')}: ${readings.length} · ${t('board.status.out')}: ${out.length} · ${t('log.noRecheck')}: ${open.length}`);
  return lines.join('\n');
}
