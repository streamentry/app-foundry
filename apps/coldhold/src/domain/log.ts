import type { ChecklistItem, ChecklistTick } from './checklist.ts';
import { dateKey, formatClock, type DateKey } from './dates.ts';
import { compareNewestFirst, isOut, STATUS_WORDS, type Reading } from './readings.ts';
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

/** Out-of-range readings in the set with no logged recheck. */
export function withoutRecheck(readings: readonly Reading[]): Reading[] {
  const index = recheckIndex(readings);
  return readings.filter((r) => isOut(r.status) && !index.has(r.id));
}

export interface SummaryInput {
  readonly from: DateKey;
  readonly to: DateKey;
  readonly units: readonly HoldUnit[];
  readonly readings: readonly Reading[];
  readonly ticks: readonly ChecklistTick[];
  readonly items: readonly ChecklistItem[];
  readonly scale: TempScale;
}

function readingLines(r: Reading, input: SummaryInput, recheck: Reading | undefined): string[] {
  const unit = input.units.find((u) => u.id === r.unitId);
  const fmt = (t: number) => formatTemp(t, input.scale);
  const limits = describeLimits({ minTenths: r.bandMin, maxTenths: r.bandMax }, fmt);
  const head = `  ${formatClock(r.takenAt)}  ${unit?.name ?? 'Unit removed'}  ${fmt(r.tenths)}  ${STATUS_WORDS[r.status]}  ${r.initials}`;
  const lines = [isOut(r.status) ? `${head}  (limits: ${limits})` : head];
  if (isOut(r.status)) lines.push(`      Action: ${r.action}${r.note ? `. Note: ${r.note}` : ''}`);
  else if (r.note) lines.push(`      Note: ${r.note}`);
  if (isOut(r.status)) {
    lines.push(recheck ? `      Recheck ${formatClock(recheck.takenAt)}: ${fmt(recheck.tenths)}, ${STATUS_WORDS[recheck.status]}` : '      No recheck logged');
  }
  return lines;
}

/** Plain-text summary of a date range for the share sheet. It lists what was entered; it makes no compliance claim. */
export function buildTextSummary(input: SummaryInput): string {
  const inRange = (key: DateKey) => key >= input.from && key <= input.to;
  const readings = input.readings.filter((r) => inRange(dateKey(new Date(r.takenAt))));
  const ticks = input.ticks.filter((t) => inRange(t.date));
  const recheck = recheckIndex(input.readings);
  const itemName = new Map(input.items.map((i) => [i.id, i.name]));
  const lines = [
    `ColdHold log ${input.from} to ${input.to}`,
    `Temperatures in °${input.scale}. Entered by staff on this device; not an official record.`,
  ];
  for (const day of groupByDay(readings, ticks).reverse()) {
    lines.push('', day.date);
    for (const r of [...day.readings].reverse()) lines.push(...readingLines(r, input, recheck.get(r.id)));
    for (const t of day.ticks) lines.push(`  ${formatClock(t.doneAt)}  Task done: ${itemName.get(t.itemId) ?? 'Task removed'}  ${t.initials}`);
  }
  const out = readings.filter((r) => isOut(r.status));
  const open = out.filter((r) => !recheck.has(r.id));
  lines.push('', `Totals: ${readings.length} readings, ${out.length} out of range, ${open.length} out of range with no recheck logged.`);
  return lines.join('\n');
}
