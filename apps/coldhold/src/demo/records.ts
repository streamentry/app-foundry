/**
 * Sample units and readings for store screenshots. Pure: every reading goes through the real buildReading, and
 * all names and notes come from the `demo.*` and `starter.*` dictionary keys so each language shows its own.
 * The board ends up with one unit out of range (no recheck yet), one due, two in range, and the log holds a day
 * or two of readings including an out-of-range reading that was rechecked, after five quieter days for the history chart.
 */
import { STARTER_TASKS, makeItem, makeTick, type ChecklistItem, type ChecklistTick } from '../domain/checklist.ts';
import { dateKey, dayStartMs } from '../domain/dates.ts';
import type { TFn } from '../domain/messages.ts';
import { buildReading, type Reading } from '../domain/readings.ts';
import type { TempScale } from '../domain/temperature.ts';
import { applySuggestion, makeUnit, type HoldUnit } from '../domain/units.ts';
import { presetSuggestion, type Preset } from '../domain/presets.ts';

export interface DemoRecords {
  readonly units: readonly HoldUnit[];
  readonly readings: readonly Reading[];
  readonly items: readonly ChecklistItem[];
  readonly ticks: readonly ChecklistTick[];
  /** Initials to remember on the device. */
  readonly initials: string;
}

const MINUTE = 60_000;

interface Row {
  readonly id: string;
  readonly unit: 0 | 1 | 2 | 3;
  readonly agoMin: number;
  readonly tenths: number;
  readonly by: 'a' | 'b';
  readonly action?: 'thermostat' | 'moved';
  readonly note?: 'door' | 'lid';
  readonly recheckOf?: string;
}

/** Tenths of °C, newest last per unit. Limits: cooler and prep rail max 5.0, freezer max -18.0, cabinet min 57.0. */
const ROWS: readonly Row[] = [
  { id: 'demo-rd-01', unit: 0, agoMin: 1800, tenths: 37, by: 'a' },
  { id: 'demo-rd-02', unit: 0, agoMin: 1560, tenths: 39, by: 'b' },
  { id: 'demo-rd-03', unit: 0, agoMin: 1320, tenths: 40, by: 'a' },
  { id: 'demo-rd-04', unit: 0, agoMin: 780, tenths: 41, by: 'b' },
  { id: 'demo-rd-05', unit: 0, agoMin: 540, tenths: 38, by: 'a' },
  { id: 'demo-rd-06', unit: 0, agoMin: 300, tenths: 43, by: 'b' },
  { id: 'demo-rd-07', unit: 0, agoMin: 25, tenths: 68, by: 'a', action: 'thermostat', note: 'door' },
  { id: 'demo-rd-08', unit: 1, agoMin: 1700, tenths: -205, by: 'b' },
  { id: 'demo-rd-09', unit: 1, agoMin: 1400, tenths: -198, by: 'a' },
  { id: 'demo-rd-10', unit: 1, agoMin: 1000, tenths: -201, by: 'b' },
  { id: 'demo-rd-11', unit: 1, agoMin: 620, tenths: -196, by: 'a' },
  { id: 'demo-rd-12', unit: 1, agoMin: 330, tenths: -199, by: 'b' },
  { id: 'demo-rd-13', unit: 2, agoMin: 1650, tenths: 32, by: 'a' },
  { id: 'demo-rd-14', unit: 2, agoMin: 1300, tenths: 35, by: 'b' },
  { id: 'demo-rd-15', unit: 2, agoMin: 900, tenths: 41, by: 'a' },
  { id: 'demo-rd-16', unit: 2, agoMin: 500, tenths: 38, by: 'b' },
  { id: 'demo-rd-17', unit: 2, agoMin: 215, tenths: 74, by: 'a', action: 'moved', note: 'lid' },
  { id: 'demo-rd-18', unit: 2, agoMin: 160, tenths: 41, by: 'b', recheckOf: 'demo-rd-17' },
  { id: 'demo-rd-19', unit: 2, agoMin: 60, tenths: 36, by: 'a' },
  { id: 'demo-rd-20', unit: 3, agoMin: 1600, tenths: 640, by: 'b' },
  { id: 'demo-rd-21', unit: 3, agoMin: 1200, tenths: 610, by: 'a' },
  { id: 'demo-rd-22', unit: 3, agoMin: 800, tenths: 620, by: 'b' },
  { id: 'demo-rd-23', unit: 3, agoMin: 400, tenths: 600, by: 'a' },
  { id: 'demo-rd-24', unit: 3, agoMin: 90, tenths: 625, by: 'b' },
];

/** Five quieter days before the readings above, so the history chart and the log have a week to show. */
const HISTORY_DAYS = [2, 3, 4, 5, 6] as const;
const HISTORY_OFFSETS_MIN = [0, 260, 530] as const;
const HISTORY_BASE: Readonly<Record<Row['unit'], number>> = { 0: 36, 1: -204, 2: 34, 3: 618 };
const WAVE = [0, 6, -4, 3, 9, -2, 5] as const;

const historyRows: readonly Row[] = HISTORY_DAYS.flatMap((day) => HISTORY_OFFSETS_MIN.flatMap((offset, slot) => (
  ([0, 1, 2, 3] as const).map((unit): Row => ({
    id: `demo-rd-h${day}${slot}${unit}`,
    unit,
    agoMin: day * 1440 + offset + unit * 3,
    tenths: HISTORY_BASE[unit] + (WAVE[(day * 3 + slot + unit) % WAVE.length] ?? 0) * (unit === 3 ? 3 : 1),
    by: (day + slot) % 2 === 0 ? 'a' : 'b',
  }))
)));

const TICK_AGO_MIN: readonly number[] = [50, 44, 38];

export function buildDemoRecords(t: TFn, now: Date, scale: TempScale = 'C'): DemoRecords {
  const nowMs = now.getTime();
  const limits = (preset: Preset) => { const { min, max } = applySuggestion(presetSuggestion(preset), scale); return { minTenths: min, maxTenths: max }; };
  const defs = [
    { id: 'demo-unit-1', name: t('demo.unit.walkin'), kind: 'cold', ...limits('fridge'), intervalHours: 4 },
    { id: 'demo-unit-2', name: t('demo.unit.freezer'), kind: 'cold', ...limits('freezer'), intervalHours: 4 },
    { id: 'demo-unit-3', name: t('demo.unit.prep'), kind: 'cold', ...limits('fridge'), intervalHours: 2 },
    { id: 'demo-unit-4', name: t('demo.unit.hot'), kind: 'hot', ...limits('hot'), intervalHours: 2 },
  ] as const;
  const units = defs.map((d) => makeUnit(d));
  const initials = { a: 'MR', b: 'JT' };
  const actions = { thermostat: t('starter.action.thermostat'), moved: t('starter.action.moved') };
  const notes = { door: t('demo.note.door'), lid: t('demo.note.lid') };
  const readings = [...historyRows, ...ROWS].map((r) => {
    const unit = units[r.unit];
    if (!unit) throw new RangeError('Demo unit missing');
    return buildReading({
      id: r.id,
      unit,
      tenths: r.tenths,
      initials: initials[r.by],
      now: nowMs - r.agoMin * MINUTE,
      action: r.action ? actions[r.action] : undefined,
      note: r.note ? notes[r.note] : undefined,
      recheckOf: r.recheckOf ?? null,
    });
  });
  const items = STARTER_TASKS.map((s, i) => makeItem({ id: `demo-task-${i + 1}`, name: t(s.key), phase: s.phase }));
  const today = dateKey(now);
  const floor = dayStartMs(today) + MINUTE;
  const ticks = TICK_AGO_MIN.map((ago, i) => makeTick({
    id: `demo-tick-${i + 1}`,
    itemId: `demo-task-${i + 1}`,
    date: today,
    doneAt: Math.max(floor, nowMs - ago * MINUTE),
    initials: initials.a,
  }));
  return { units, readings, items, ticks, initials: initials.a };
}
