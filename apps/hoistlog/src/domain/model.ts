/**
 * HoistLog records: buildings, elevator units, per-unit recurring tasks, visits and findings.
 * Pure data and validation only. Intervals, names and priorities are entered by the mechanic; the app
 * records them and does date arithmetic. It makes no safety, code or inspection determination.
 */
import { assertDateKey, daysBetween, type DateKey } from './dates.ts';
import { cleanText, MAX_NAME, MAX_NOTES, MAX_SHORT, MAX_TEXT } from './text.ts';

export const UNIT_TYPES = ['traction', 'hydraulic', 'mrl', 'freight', 'lula', 'escalator', 'other'] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const UNIT_TYPE_LABELS: Readonly<Record<UnitType, string>> = {
  traction: 'Traction',
  hydraulic: 'Hydraulic',
  mrl: 'MRL',
  freight: 'Freight',
  lula: 'LULA',
  escalator: 'Escalator',
  other: 'Other',
};

export const UNIT_TYPE_CODES: Readonly<Record<UnitType, string>> = {
  traction: 'TRC', hydraulic: 'HYD', mrl: 'MRL', freight: 'FRT', lula: 'LULA', escalator: 'ESC', other: 'OTH',
};

export const PRIORITIES = ['low', 'med', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];
export const PRIORITY_LABELS: Readonly<Record<Priority, string>> = { low: 'Low', med: 'Medium', high: 'High' };

export const MIN_INTERVAL_MONTHS = 1;
export const MAX_INTERVAL_MONTHS = 120;
export const MAX_COMPLETED_PER_VISIT = 40;

export interface Building {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  /** Free-text access notes. The app suggests not storing door or lockbox codes here. */
  readonly accessNotes: string;
}

export interface Unit {
  readonly id: string;
  readonly buildingId: string;
  /** What the mechanic calls the unit, for example "Car 2" or "Freight A". */
  readonly designation: string;
  readonly type: UnitType;
  /** State or registry number as free text. */
  readonly registry: string;
  /** Capacity as free text, for example "2500 lb". */
  readonly capacity: string;
  /** Floors served as free text, for example "L to 6". */
  readonly floors: string;
}

export interface Task {
  readonly id: string;
  readonly unitId: string;
  readonly name: string;
  readonly intervalMonths: number;
  /** Date the task was last done, or null when no date has been recorded. */
  readonly lastDone: DateKey | null;
}

export interface TaskTemplate {
  readonly id: string;
  readonly name: string;
  readonly intervalMonths: number;
}

export interface CompletedTask {
  /** Null once the task itself was deleted; the name is kept so the visit still reads correctly. */
  readonly taskId: string | null;
  readonly name: string;
}

export interface Visit {
  readonly id: string;
  readonly buildingId: string;
  readonly unitId: string;
  readonly date: DateKey;
  /** True for an unscheduled call-back. */
  readonly callback: boolean;
  readonly notes: string;
  readonly completed: readonly CompletedTask[];
}

export interface Finding {
  readonly id: string;
  readonly buildingId: string;
  readonly unitId: string;
  readonly visitId: string | null;
  readonly description: string;
  readonly priority: Priority;
  /** Recorded as the mechanic wrote it; not a safety determination. */
  readonly redTagged: boolean;
  readonly openedOn: DateKey;
  readonly closedOn: DateKey | null;
  readonly resolution: string;
}

function requireIds(...ids: readonly string[]): void {
  if (ids.some((id) => !id)) throw new RangeError('Missing id');
}

export function makeInterval(value: number): number {
  if (!Number.isInteger(value) || value < MIN_INTERVAL_MONTHS || value > MAX_INTERVAL_MONTHS) {
    throw new RangeError(`Interval must be a whole number of months from ${MIN_INTERVAL_MONTHS} to ${MAX_INTERVAL_MONTHS}`);
  }
  return value;
}

/** Strict months parsing: digits only. Returns null for an empty field. */
export function parseInterval(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}$/.test(raw)) throw new RangeError('Enter the interval as whole months, like 1, 12 or 60');
  return makeInterval(Number(raw));
}

export function makeBuilding(input: Building): Building {
  requireIds(input.id);
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Building name', true),
    address: cleanText(input.address, MAX_TEXT, 'Address'),
    accessNotes: cleanText(input.accessNotes, MAX_TEXT, 'Access notes'),
  };
}

export function makeUnit(input: Unit): Unit {
  requireIds(input.id, input.buildingId);
  if (!UNIT_TYPES.includes(input.type)) throw new RangeError('Unknown unit type');
  return {
    id: input.id,
    buildingId: input.buildingId,
    designation: cleanText(input.designation, MAX_SHORT, 'Unit designation', true),
    type: input.type,
    registry: cleanText(input.registry, MAX_SHORT, 'Registry number'),
    capacity: cleanText(input.capacity, MAX_SHORT, 'Capacity'),
    floors: cleanText(input.floors, MAX_SHORT, 'Floors served'),
  };
}

export function makeTask(input: Task): Task {
  requireIds(input.id, input.unitId);
  return {
    id: input.id,
    unitId: input.unitId,
    name: cleanText(input.name, MAX_NAME, 'Task name', true),
    intervalMonths: makeInterval(input.intervalMonths),
    lastDone: input.lastDone ? assertDateKey(input.lastDone) : null,
  };
}

export function makeTemplate(input: TaskTemplate): TaskTemplate {
  requireIds(input.id);
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Task name', true),
    intervalMonths: makeInterval(input.intervalMonths),
  };
}

export function makeVisit(input: Visit): Visit {
  requireIds(input.id, input.buildingId, input.unitId);
  if (input.completed.length > MAX_COMPLETED_PER_VISIT) throw new RangeError('Too many tasks in one visit');
  const taskIds = input.completed.map((c) => c.taskId).filter((id): id is string => id !== null);
  if (new Set(taskIds).size !== taskIds.length) throw new RangeError('A task is listed twice in one visit');
  return {
    id: input.id,
    buildingId: input.buildingId,
    unitId: input.unitId,
    date: assertDateKey(input.date),
    callback: input.callback === true,
    notes: cleanText(input.notes, MAX_NOTES, 'Work notes'),
    completed: input.completed.map((c) => ({ taskId: c.taskId, name: cleanText(c.name, MAX_NAME, 'Task name', true) })),
  };
}

export function makeFinding(input: Finding): Finding {
  requireIds(input.id, input.buildingId, input.unitId);
  if (!PRIORITIES.includes(input.priority)) throw new RangeError('Unknown priority');
  const openedOn = assertDateKey(input.openedOn);
  const resolution = cleanText(input.resolution, MAX_TEXT, 'Resolution');
  const closedOn = input.closedOn ? assertDateKey(input.closedOn) : null;
  if (closedOn !== null) {
    if (!resolution) throw new RangeError('Describe how the finding was resolved before closing it');
    if (daysBetween(openedOn, closedOn) < 0) throw new RangeError('A finding cannot close before it was opened');
  } else if (resolution) {
    throw new RangeError('Only a closed finding can have a resolution');
  }
  return {
    id: input.id,
    buildingId: input.buildingId,
    unitId: input.unitId,
    visitId: input.visitId ? input.visitId : null,
    description: cleanText(input.description, MAX_TEXT, 'Finding', true),
    priority: input.priority,
    redTagged: input.redTagged === true,
    openedOn,
    closedOn,
    resolution,
  };
}

/** Closes an open finding. Returns a new record; closed findings stay in history. */
export function closeFinding(finding: Finding, closedOn: DateKey, resolution: string): Finding {
  if (finding.closedOn !== null) throw new RangeError('This finding is already closed');
  return makeFinding({ ...finding, closedOn, resolution });
}

/** Starter task names. Intervals are editable starting points, not requirements of any jurisdiction. */
export const STARTER_TEMPLATES: readonly Omit<TaskTemplate, 'id'>[] = [
  { name: 'Monthly maintenance visit', intervalMonths: 1 },
  { name: 'Annual test', intervalMonths: 12 },
  { name: 'Five-year test', intervalMonths: 60 },
  { name: 'Hydraulic oil/leak check', intervalMonths: 3 },
  { name: 'Door equipment check', intervalMonths: 3 },
  { name: 'Pit inspection', intervalMonths: 6 },
];

export function starterTemplates(): TaskTemplate[] {
  return STARTER_TEMPLATES.map((t, i) => makeTemplate({ id: `tpl-starter-${i + 1}`, ...t }));
}
