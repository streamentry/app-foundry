/**
 * HullLedger records: vessels, their engine-hour meter readings, owner-defined service items
 * with a service log, expiring equipment, and a launch-prep checklist.
 *
 * HullLedger is a record keeper. It never suggests service intervals or expiry dates, and never
 * describes a vessel or its equipment as safe, approved, compliant or seaworthy.
 */
import { assertDateKey, type DateKey } from './dates.ts';
import { assertCost } from './money.ts';
import { cleanText, MAX_NAME, MAX_TEXT } from './text.ts';

export const VESSEL_TYPES = ['powerboat', 'sailboat', 'pwc', 'pontoon', 'other'] as const;
export type VesselType = (typeof VESSEL_TYPES)[number];
export const VESSEL_LABELS: Readonly<Record<VesselType, string>> = {
  powerboat: 'Powerboat',
  sailboat: 'Sailboat',
  pwc: 'Personal watercraft',
  pontoon: 'Pontoon',
  other: 'Other',
};

export const SERVICE_KINDS = [
  'engine-oil',
  'impeller',
  'gear-oil',
  'anodes',
  'bottom-paint',
  'rigging',
  'batteries',
  'bilge-pump',
  'other',
] as const;
export type ServiceKind = (typeof SERVICE_KINDS)[number];
export const SERVICE_LABELS: Readonly<Record<ServiceKind, string>> = {
  'engine-oil': 'Engine oil',
  impeller: 'Impeller',
  'gear-oil': 'Lower-unit gear oil',
  anodes: 'Anodes',
  'bottom-paint': 'Bottom paint',
  rigging: 'Rigging',
  batteries: 'Batteries',
  'bilge-pump': 'Bilge pump',
  other: 'Other',
};

export const EQUIPMENT_KINDS = [
  'flares',
  'extinguisher',
  'beacon-battery',
  'beacon-registration',
  'lifejacket-cartridge',
  'first-aid',
  'registration',
  'insurance',
  'other',
] as const;
export type EquipmentKind = (typeof EQUIPMENT_KINDS)[number];
export const EQUIPMENT_LABELS: Readonly<Record<EquipmentKind, string>> = {
  flares: 'Flares',
  extinguisher: 'Fire extinguisher',
  'beacon-battery': 'EPIRB / PLB battery',
  'beacon-registration': 'EPIRB / PLB registration',
  'lifejacket-cartridge': 'Life-jacket cartridge',
  'first-aid': 'First-aid kit',
  registration: 'Registration document',
  insurance: 'Insurance document',
  other: 'Other',
};

export const DONE_BY = ['diy', 'yard'] as const;
export type DoneBy = (typeof DONE_BY)[number];
export const DONE_BY_LABELS: Readonly<Record<DoneBy, string>> = {
  diy: 'DIY',
  yard: 'Yard / mechanic',
};

export interface Vessel {
  readonly id: string;
  readonly name: string;
  readonly type: VesselType;
  /** Owner-entered registration number or hull ID, free text. Not validated against any registry. */
  readonly registration: string;
  readonly notes: string;
  /** The day the owner started the current launch-prep list. */
  readonly checklistStarted: DateKey;
}

/** One engine-hour meter reading. Hours are integer tenths (1234.5 h → 12345). */
export interface MeterReading {
  readonly id: string;
  readonly vesselId: string;
  readonly date: DateKey;
  readonly tenths: number;
  /** Owner confirmed the meter was replaced or reset at this reading. */
  readonly meterReset: boolean;
}

export interface ServiceItem {
  readonly id: string;
  readonly vesselId: string;
  readonly kind: ServiceKind;
  /** Owner label; falls back to the kind's label when blank. Required for "other". */
  readonly label: string;
  /** Owner-set interval in whole months, or null. */
  readonly intervalMonths: number | null;
  /** Owner-set interval in whole engine hours, or null. */
  readonly intervalHours: number | null;
  readonly notes: string;
}

export interface ServiceEntry {
  readonly id: string;
  readonly itemId: string;
  readonly date: DateKey;
  /** Engine-hour meter at the time of service, integer tenths, or null if not noted. */
  readonly tenths: number | null;
  readonly meterReset: boolean;
  readonly doneBy: DoneBy;
  readonly costMinor: number | null;
  readonly note: string;
}

export interface EquipmentItem {
  readonly id: string;
  readonly vesselId: string;
  readonly kind: EquipmentKind;
  readonly label: string;
  /** Expiry date exactly as the owner read it from the item or document. */
  readonly expires: DateKey;
  readonly notes: string;
}

export interface ChecklistItem {
  readonly id: string;
  readonly vesselId: string;
  readonly text: string;
  readonly position: number;
  /** The date the owner ticked it this season, or null. */
  readonly doneOn: DateKey | null;
}

export const MAX_INTERVAL_MONTHS = 240;
export const MAX_INTERVAL_HOURS = 10_000;
/** 99,999.9 h — the largest value a typical marine hour meter shows. */
export const MAX_TENTHS = 999_999;
export const MAX_CHECK_TEXT = 120;
export const MAX_CHECK_ITEMS = 80;

function need(id: string, ...links: string[]): void {
  if (!id || links.some((l) => !l)) throw new RangeError('Missing id');
}

function oneOf<T extends string>(value: string, options: readonly T[], label: string): T {
  if (!(options as readonly string[]).includes(value)) throw new RangeError(`Unknown ${label}`);
  return value as T;
}

function wholeInRange(value: number | null, max: number, label: string): number | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 1 || value > max)
    throw new RangeError(`${label} must be a whole number from 1 to ${max}`);
  return value;
}

export function assertTenths(value: number | null): number | null {
  if (value === null) return null;
  if (!Number.isInteger(value) || value < 0 || value > MAX_TENTHS)
    throw new RangeError('Engine hours must be between 0 and 99,999.9');
  return value;
}

export function makeVessel(input: Vessel): Vessel {
  need(input.id);
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Vessel name', true),
    type: oneOf(input.type, VESSEL_TYPES, 'vessel type'),
    registration: cleanText(input.registration, MAX_NAME, 'Registration or hull ID'),
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
    checklistStarted: assertDateKey(input.checklistStarted),
  };
}

export function makeReading(input: MeterReading): MeterReading {
  need(input.id, input.vesselId);
  const tenths = assertTenths(input.tenths);
  if (tenths === null) throw new RangeError('Enter the meter reading');
  return {
    id: input.id,
    vesselId: input.vesselId,
    date: assertDateKey(input.date),
    tenths,
    meterReset: input.meterReset === true,
  };
}

export function makeServiceItem(input: ServiceItem): ServiceItem {
  need(input.id, input.vesselId);
  const kind = oneOf(input.kind, SERVICE_KINDS, 'service item');
  const intervalMonths = wholeInRange(input.intervalMonths, MAX_INTERVAL_MONTHS, 'Months interval');
  const intervalHours = wholeInRange(
    input.intervalHours,
    MAX_INTERVAL_HOURS,
    'Engine-hours interval',
  );
  return {
    id: input.id,
    vesselId: input.vesselId,
    kind,
    label: cleanText(input.label, MAX_NAME, 'Name', kind === 'other'),
    intervalMonths,
    intervalHours,
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeEntry(input: ServiceEntry): ServiceEntry {
  need(input.id, input.itemId);
  const tenths = assertTenths(input.tenths);
  return {
    id: input.id,
    itemId: input.itemId,
    date: assertDateKey(input.date),
    tenths,
    meterReset: tenths !== null && input.meterReset === true,
    doneBy: oneOf(input.doneBy, DONE_BY, 'service type'),
    costMinor: assertCost(input.costMinor),
    note: cleanText(input.note, MAX_TEXT, 'Note'),
  };
}

export function makeEquipment(input: EquipmentItem): EquipmentItem {
  need(input.id, input.vesselId);
  const kind = oneOf(input.kind, EQUIPMENT_KINDS, 'equipment type');
  return {
    id: input.id,
    vesselId: input.vesselId,
    kind,
    label: cleanText(input.label, MAX_NAME, 'Name', kind === 'other'),
    expires: assertDateKey(input.expires),
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeCheckItem(input: ChecklistItem): ChecklistItem {
  need(input.id, input.vesselId);
  if (!Number.isInteger(input.position) || input.position < 0 || input.position > 10_000)
    throw new RangeError('Bad list position');
  return {
    id: input.id,
    vesselId: input.vesselId,
    text: cleanText(input.text, MAX_CHECK_TEXT, 'List item', true),
    position: input.position,
    doneOn: input.doneOn ? assertDateKey(input.doneOn) : null,
  };
}

export function serviceName(item: Pick<ServiceItem, 'kind' | 'label'>): string {
  return item.label || SERVICE_LABELS[item.kind];
}

export function equipmentName(item: Pick<EquipmentItem, 'kind' | 'label'>): string {
  return item.label || EQUIPMENT_LABELS[item.kind];
}
