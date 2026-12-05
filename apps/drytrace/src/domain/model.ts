/**
 * DryTrace records: jobs, rooms, moisture points, daily readings and equipment.
 *
 * Boundaries: every value is typed in by the user from their own meter and their own dry reference.
 * Readings are integer tenths in the point's own meter mode; modes are never compared across points.
 * This is a record keeper, not a standards or compliance tool.
 */
import { assertDateKey, daysBetween, type DateKey } from './dates.ts';
import { normalizeDecimalInput } from './decimalInput.ts';

export const MAX_NAME = 80;
export const MAX_ADDRESS = 160;
export const MAX_LABEL = 40;
export const MAX_MODE = 12;
export const MAX_NOTES = 500;
/** 9,999.9 in the meter's own units, stored as tenths. */
export const MAX_TENTHS = 99_999;

export interface Job {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly lossDate: DateKey;
  /** User-chosen label such as a water category, as free text. Not validated against any standard. */
  readonly categoryLabel: string;
  /** User-chosen label such as a damage class, as free text. */
  readonly classLabel: string;
  readonly notes: string;
  readonly closedOn: DateKey | null;
  /** True when the job was closed while some points were still above goal. */
  readonly closedEarly: boolean;
}

export interface Room {
  readonly id: string;
  readonly jobId: string;
  readonly name: string;
  readonly position: number;
}

export interface Point {
  readonly id: string;
  readonly jobId: string;
  readonly roomId: string;
  readonly material: string;
  readonly location: string;
  /** Meter mode label chosen by the user, e.g. %MC or REL. */
  readonly mode: string;
  /** Dry goal in tenths from an unaffected reference of the same material, or null when not set yet. */
  readonly goalTenths: number | null;
  readonly position: number;
}

export interface Reading {
  readonly id: string;
  readonly jobId: string;
  readonly pointId: string;
  readonly date: DateKey;
  readonly tenths: number;
  readonly recordedAt: string;
  /** Set whenever the value is changed after it was first saved. */
  readonly editedAt: string | null;
  /** The value first saved, kept once the reading has been edited. */
  readonly originalTenths: number | null;
}

export const EQUIPMENT_KINDS = ['dehumidifier', 'airMover', 'airScrubber', 'heater', 'other'] as const;
export type EquipmentKind = (typeof EQUIPMENT_KINDS)[number];

export const EQUIPMENT_LABELS: Readonly<Record<EquipmentKind, string>> = {
  dehumidifier: 'Dehumidifier',
  airMover: 'Air mover',
  airScrubber: 'Air scrubber',
  heater: 'Heater',
  other: 'Other',
};

export interface Equipment {
  readonly id: string;
  readonly jobId: string;
  readonly roomId: string | null;
  readonly kind: EquipmentKind;
  /** The unit's own ID or tag as the user writes it. */
  readonly label: string;
  readonly placedOn: DateKey;
  readonly removedOn: DateKey | null;
}

/** Starting points only: the user edits or replaces these in the job form. They are not a standard. */
export const CATEGORY_STARTERS = ['Clean water', 'Grey water', 'Black water'] as const;
export const CLASS_STARTERS = ['Class 1', 'Class 2', 'Class 3', 'Class 4'] as const;
export const MODE_PRESETS = ['%MC', 'REL'] as const;
export const DEFAULT_MODE = '%MC';

// ───────────────────────── Text and numbers ─────────────────────────

export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const text = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && text.length === 0) throw new RangeError(`${label} is required`);
  if (text.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return text;
}

function assertTenths(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_TENTHS) {
    throw new RangeError(`${label} must be between 0 and 9999.9`);
  }
  return value;
}

/** Strict reading parser: digits with at most one decimal place. Returns tenths, or null when empty. */
export function parseTenths(input: string, decimalSep: '.' | ',' = '.'): number | null {
  const raw = normalizeDecimalInput(input, decimalSep).trim().replace(',', '.');
  if (raw === '') return null;
  const m = /^(\d{1,4})(?:\.(\d))?$/.exec(raw);
  if (!m) throw new RangeError('Enter a number with at most one decimal place, like 12.5');
  return Number(m[1]) * 10 + Number(m[2] ?? '0');
}

/** Display/edit text for tenths. Pass the device separator for TextInput values; exports keep ".". */
export function formatTenths(tenths: number, decimalSep: '.' | ',' = '.'): string {
  return `${Math.floor(tenths / 10)}${decimalSep}${tenths % 10}`;
}

export function nextPosition(items: readonly { readonly position: number }[]): number {
  return items.reduce((max, i) => Math.max(max, i.position), -1) + 1;
}

// ───────────────────────── Validators (return new, clean records) ─────────────────────────

function cleanId(value: string, label: string): string {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(value)) throw new RangeError(`${label} id is not valid`);
  return value;
}

export function makeJob(input: Job): Job {
  const closedOn = input.closedOn === null ? null : assertDateKey(input.closedOn);
  const lossDate = assertDateKey(input.lossDate);
  if (closedOn !== null && daysBetween(lossDate, closedOn) < 0) throw new RangeError('A job cannot close before the loss date');
  return {
    id: cleanId(input.id, 'Job'),
    name: cleanText(input.name, MAX_NAME, 'Job name', true),
    address: cleanText(input.address, MAX_ADDRESS, 'Address'),
    lossDate,
    categoryLabel: cleanText(input.categoryLabel, MAX_LABEL, 'Category label'),
    classLabel: cleanText(input.classLabel, MAX_LABEL, 'Class label'),
    notes: cleanText(input.notes, MAX_NOTES, 'Notes'),
    closedOn,
    closedEarly: closedOn !== null && input.closedEarly,
  };
}

function assertPosition(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) throw new RangeError('Order is not valid');
  return value;
}

export function makeRoom(input: Room): Room {
  return {
    id: cleanId(input.id, 'Room'),
    jobId: cleanId(input.jobId, 'Job'),
    name: cleanText(input.name, MAX_NAME, 'Room name', true),
    position: assertPosition(input.position),
  };
}

export function makePoint(input: Point): Point {
  return {
    id: cleanId(input.id, 'Point'),
    jobId: cleanId(input.jobId, 'Job'),
    roomId: cleanId(input.roomId, 'Room'),
    material: cleanText(input.material, MAX_NAME, 'Material', true),
    location: cleanText(input.location, MAX_NAME, 'Location'),
    mode: cleanText(input.mode, MAX_MODE, 'Meter mode', true),
    goalTenths: input.goalTenths === null ? null : assertTenths(input.goalTenths, 'Dry goal'),
    position: assertPosition(input.position),
  };
}

function assertTimestamp(value: string, label: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(value) || Number.isNaN(Date.parse(value))) throw new RangeError(`${label} is not a valid time`);
  return value;
}

export function makeReading(input: Reading): Reading {
  const editedAt = input.editedAt === null ? null : assertTimestamp(input.editedAt, 'Edit time');
  const originalTenths = input.originalTenths === null ? null : assertTenths(input.originalTenths, 'Original reading');
  if ((editedAt === null) !== (originalTenths === null)) throw new RangeError('An edited reading needs both its edit time and original value');
  return {
    id: cleanId(input.id, 'Reading'),
    jobId: cleanId(input.jobId, 'Job'),
    pointId: cleanId(input.pointId, 'Point'),
    date: assertDateKey(input.date),
    tenths: assertTenths(input.tenths, 'Reading'),
    recordedAt: assertTimestamp(input.recordedAt, 'Recorded time'),
    editedAt,
    originalTenths,
  };
}

export function makeEquipment(input: Equipment): Equipment {
  if (!(EQUIPMENT_KINDS as readonly string[]).includes(input.kind)) throw new RangeError('Equipment type is not valid');
  const placedOn = assertDateKey(input.placedOn);
  const removedOn = input.removedOn === null ? null : assertDateKey(input.removedOn);
  if (removedOn !== null && daysBetween(placedOn, removedOn) < 0) throw new RangeError('A unit cannot be removed before it was placed');
  return {
    id: cleanId(input.id, 'Equipment'),
    jobId: cleanId(input.jobId, 'Job'),
    roomId: input.roomId === null ? null : cleanId(input.roomId, 'Room'),
    kind: input.kind,
    label: cleanText(input.label, MAX_LABEL, 'Unit ID'),
    placedOn,
    removedOn,
  };
}
