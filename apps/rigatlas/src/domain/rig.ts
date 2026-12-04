/**
 * RigAtlas domain: rigs (motorhomes, trailers, campers), their components, meter readings and
 * service history. Pure functions only.
 *
 * RigAtlas records what the owner enters. Every interval comes from the owner; the app never
 * suggests manufacturer schedules, never reads manuals for you and never certifies that a rig
 * is roadworthy or safe.
 */

export type DateKey = string;

export const RIG_KINDS = ['classA', 'classB', 'classC', 'travelTrailer', 'fifthWheel', 'camperVan', 'truckCamper'] as const;
export type RigKind = (typeof RIG_KINDS)[number];

export const RIG_LABELS: Readonly<Record<RigKind, string>> = {
  classA: 'Class A motorhome',
  classB: 'Class B motorhome',
  classC: 'Class C motorhome',
  travelTrailer: 'Travel trailer',
  fifthWheel: 'Fifth wheel',
  camperVan: 'Camper van',
  truckCamper: 'Truck camper',
};

export const DISTANCE_UNITS = ['mi', 'km'] as const;
export type DistanceUnit = (typeof DISTANCE_UNITS)[number];
export const UNIT_LABELS: Readonly<Record<DistanceUnit, string>> = { mi: 'Miles', km: 'Kilometres' };

export const COMPONENT_KINDS = [
  'generator', 'roof', 'tires', 'brakes', 'batteries', 'waterHeater', 'slideOuts', 'chassisOil', 'lpSystem', 'airCon', 'other',
] as const;
export type ComponentKind = (typeof COMPONENT_KINDS)[number];

export const COMPONENT_LABELS: Readonly<Record<ComponentKind, string>> = {
  generator: 'Generator',
  roof: 'Roof & seals',
  tires: 'Tires',
  brakes: 'Brakes',
  batteries: 'House batteries',
  waterHeater: 'Water heater',
  slideOuts: 'Slide-outs',
  chassisOil: 'Chassis oil',
  lpSystem: 'LP system',
  airCon: 'Air conditioning',
  other: 'Other',
};

/** Short route-shield codes, max four characters. */
export const COMPONENT_CODES: Readonly<Record<ComponentKind, string>> = {
  generator: 'GEN',
  roof: 'ROOF',
  tires: 'TIRE',
  brakes: 'BRK',
  batteries: 'BATT',
  waterHeater: 'H2O',
  slideOuts: 'SLDE',
  chassisOil: 'OIL',
  lpSystem: 'LP',
  airCon: 'A/C',
  other: 'MISC',
};

export const METERS = ['odometer', 'generator', 'engine'] as const;
export type Meter = (typeof METERS)[number];
export const HOUR_METERS = ['generator', 'engine'] as const;
export type HourMeter = (typeof HOUR_METERS)[number];

export const METER_LABELS: Readonly<Record<Meter, string>> = {
  odometer: 'Odometer',
  generator: 'Generator hours',
  engine: 'Engine hours',
};
export const HOUR_METER_LABELS: Readonly<Record<HourMeter, string>> = { generator: 'Generator hours', engine: 'Engine hours' };

export const PERFORMERS = ['shop', 'diy'] as const;
export type Performer = (typeof PERFORMERS)[number];
export const PERFORMER_LABELS: Readonly<Record<Performer, string>> = { shop: 'Shop', diy: 'DIY' };

export interface Rig {
  readonly id: string;
  readonly name: string;
  readonly kind: RigKind;
  /** Unit for the odometer and every distance interval on this rig. */
  readonly distanceUnit: DistanceUnit;
  readonly notes: string;
}

export interface RigComponent {
  readonly id: string;
  readonly rigId: string;
  readonly name: string;
  readonly kind: ComponentKind;
  /** Owner-set intervals; any may be null. Whichever comes first triggers. */
  readonly intervalMonths: number | null;
  readonly intervalDistance: number | null;
  readonly intervalHours: number | null;
  /** Which hour meter `intervalHours` and service hour readings refer to. */
  readonly hourMeter: HourMeter;
  /** Where the owner's schedule comes from, e.g. "generator manual p. 42". Free text, never parsed. */
  readonly manualRef: string;
  readonly notes: string;
}

export interface ServiceEntry {
  readonly id: string;
  readonly componentId: string;
  readonly date: DateKey;
  /** Odometer at service, in the rig's unit. */
  readonly odometer: number | null;
  /** Hour meter at service, on the component's hour meter. */
  readonly hours: number | null;
  readonly performer: Performer;
  readonly shop: string;
  /** Integer minor units (cents) in the owner's own currency, or null. */
  readonly costMinor: number | null;
  readonly manualRef: string;
  readonly note: string;
}

export interface MeterReading {
  readonly id: string;
  readonly rigId: string;
  readonly meter: Meter;
  readonly date: DateKey;
  readonly value: number;
}

export const MAX_NAME = 60;
export const MAX_TEXT = 500;
export const MAX_REF = 120;
export const MAX_INTERVAL_MONTHS = 240;
export const MAX_INTERVAL_DISTANCE = 1_000_000;
export const MAX_INTERVAL_HOURS = 100_000;
export const MAX_ODOMETER = 9_999_999;
export const MAX_HOURS = 999_999;
export const MAX_COST_MINOR = 100_000_000_00;
export const DUE_SOON_DAYS = 30;
/** A meter interval is "due soon" when 10% or less of it remains. */
export const DUE_SOON_FRACTION = 0.1;

// ───────────────────────────── dates

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function assertDateKey(value: string): DateKey {
  const m = DATE_RE.exec(value);
  if (!m) throw new RangeError('Dates must look like 2026-12-04');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || y > 2200 || probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) {
    throw new RangeError('That date does not exist');
  }
  return value;
}

export function dateKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Local noon on the given day, so DST shifts never move it to another date. */
export function fromDateKey(key: DateKey): Date {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d, 12);
}

/** Calendar-month addition that clamps to the month's last day (Jan 31 + 1 → Feb 28/29). */
export function addMonths(key: DateKey, months: number): DateKey {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  const targetIndex = (m - 1) + months;
  const ty = y + Math.floor(targetIndex / 12);
  const tm = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, '0')}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
}

function utcDay(key: DateKey): number {
  assertDateKey(key);
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). DST-safe. */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((utcDay(to) - utcDay(from)) / 86_400_000);
}

// ───────────────────────────── validation

export function cleanText(value: string, max: number, label: string, required = false): string {
  // eslint-disable-next-line no-control-regex -- strip invisible control characters from user text
  const trimmed = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (required && !trimmed) throw new RangeError(`${label} is required`);
  if (trimmed.length > max) throw new RangeError(`${label} must be ${max} characters or fewer`);
  return trimmed;
}

function boundedInt(value: number | null, min: number, max: number, message: string): number | null {
  if (value === null) return null;
  if (!Number.isSafeInteger(value) || value < min || value > max) throw new RangeError(message);
  return value;
}

export function makeRig(input: Rig): Rig {
  if (!input.id) throw new RangeError('Missing id');
  if (!RIG_KINDS.includes(input.kind)) throw new RangeError('Unknown rig type');
  if (!DISTANCE_UNITS.includes(input.distanceUnit)) throw new RangeError('Unknown distance unit');
  return {
    id: input.id,
    name: cleanText(input.name, MAX_NAME, 'Name', true),
    kind: input.kind,
    distanceUnit: input.distanceUnit,
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeComponent(input: RigComponent): RigComponent {
  if (!input.id || !input.rigId) throw new RangeError('Missing id');
  if (!COMPONENT_KINDS.includes(input.kind)) throw new RangeError('Unknown component type');
  if (!HOUR_METERS.includes(input.hourMeter)) throw new RangeError('Unknown hour meter');
  return {
    id: input.id,
    rigId: input.rigId,
    name: cleanText(input.name, MAX_NAME, 'Name', true),
    kind: input.kind,
    intervalMonths: boundedInt(input.intervalMonths, 1, MAX_INTERVAL_MONTHS, `Months must be 1–${MAX_INTERVAL_MONTHS}`),
    intervalDistance: boundedInt(input.intervalDistance, 1, MAX_INTERVAL_DISTANCE, 'Distance interval must be a whole number above 0'),
    intervalHours: boundedInt(input.intervalHours, 1, MAX_INTERVAL_HOURS, 'Hours interval must be a whole number above 0'),
    hourMeter: input.hourMeter,
    manualRef: cleanText(input.manualRef, MAX_REF, 'Manual reference'),
    notes: cleanText(input.notes, MAX_TEXT, 'Notes'),
  };
}

export function makeEntry(input: ServiceEntry): ServiceEntry {
  if (!input.id || !input.componentId) throw new RangeError('Missing id');
  if (!PERFORMERS.includes(input.performer)) throw new RangeError('Choose shop or DIY');
  return {
    id: input.id,
    componentId: input.componentId,
    date: assertDateKey(input.date),
    odometer: boundedInt(input.odometer, 0, MAX_ODOMETER, 'Odometer reading is out of range'),
    hours: boundedInt(input.hours, 0, MAX_HOURS, 'Hour meter reading is out of range'),
    performer: input.performer,
    shop: cleanText(input.shop, MAX_NAME, 'Shop'),
    costMinor: boundedInt(input.costMinor, 0, MAX_COST_MINOR, 'Cost must be a positive amount'),
    manualRef: cleanText(input.manualRef, MAX_REF, 'Manual reference'),
    note: cleanText(input.note, MAX_TEXT, 'Note'),
  };
}

export function makeReading(input: MeterReading): MeterReading {
  if (!input.id || !input.rigId) throw new RangeError('Missing id');
  if (!METERS.includes(input.meter)) throw new RangeError('Unknown meter');
  const max = input.meter === 'odometer' ? MAX_ODOMETER : MAX_HOURS;
  return {
    id: input.id,
    rigId: input.rigId,
    meter: input.meter,
    date: assertDateKey(input.date),
    value: boundedInt(input.value, 0, max, `${METER_LABELS[input.meter]} reading is out of range`) as number,
  };
}

// ───────────────────────────── parsing & formatting

/** Strict money parsing into integer minor units. Accepts "120", "120.5", "1,250.00". */
export function parseMoney(text: string): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}(,\d{3})*(\.\d{1,2})?$|^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new RangeError('Enter a cost like 350 or 1,250.00');
  }
  const [whole, frac = ''] = raw.replace(/,/g, '').split('.') as [string, string?];
  const minor = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isSafeInteger(minor) || minor > MAX_COST_MINOR) throw new RangeError('That cost is too large');
  return minor;
}

export function formatMoney(minor: number | null): string {
  if (minor === null) return '';
  const whole = Math.floor(minor / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${whole}.${String(minor % 100).padStart(2, '0')}`;
}

/** Strict whole-number parsing for meters and intervals. Accepts "45200" or "45,200". */
export function parseWhole(text: string, label: string, max: number): number | null {
  const raw = text.trim();
  if (!raw) return null;
  if (!/^\d{1,3}(,\d{3})+$|^\d+$/.test(raw)) throw new RangeError(`${label} must be a whole number, like 45,200`);
  const value = Number(raw.replace(/,/g, ''));
  if (!Number.isSafeInteger(value) || value > max) throw new RangeError(`${label} is too large`);
  return value;
}

export function formatWhole(value: number | null): string {
  if (value === null) return '';
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Odometer-drum digits: zero-padded to at least `width`. */
export function drumDigits(value: number | null, width = 6): string[] {
  if (value === null) return Array.from({ length: width }, () => '–');
  return String(value).padStart(width, '0').split('');
}

export function meterUnit(meter: Meter, unit: DistanceUnit): string {
  return meter === 'odometer' ? unit : 'hrs';
}

/** Atlas grid reference by position: A1, B1, C1, D1, A2 … */
export const GRID_COLUMNS = 'ABCD';
export function gridRef(index: number): string {
  if (!Number.isInteger(index) || index < 0) throw new RangeError('Grid index must be a whole number');
  return `${GRID_COLUMNS[index % GRID_COLUMNS.length]}${Math.floor(index / GRID_COLUMNS.length) + 1}`;
}

export function newId(prefix: string, now = Date.now(), random = Math.random): string {
  return `${prefix}_${now.toString(36)}${Math.floor(random() * 36 ** 6).toString(36).padStart(6, '0')}`;
}

// ───────────────────────────── meters

export interface MeterObservation {
  readonly source: 'reading' | 'service';
  readonly id: string;
  readonly date: DateKey;
  readonly value: number;
}

/** Every known value of one meter on one rig: standalone readings plus readings taken at service. */
export function meterObservations(
  rigId: string,
  meter: Meter,
  readings: readonly MeterReading[],
  components: readonly RigComponent[],
  entries: readonly ServiceEntry[],
): MeterObservation[] {
  const own = new Map(components.filter((c) => c.rigId === rigId).map((c) => [c.id, c]));
  const out: MeterObservation[] = readings
    .filter((r) => r.rigId === rigId && r.meter === meter)
    .map((r) => ({ source: 'reading', id: r.id, date: r.date, value: r.value }));
  for (const e of entries) {
    const c = own.get(e.componentId);
    if (!c) continue;
    const value = meter === 'odometer' ? e.odometer : c.hourMeter === meter ? e.hours : null;
    if (value !== null) out.push({ source: 'service', id: e.id, date: e.date, value });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.value - b.value || a.id.localeCompare(b.id));
}

/** Latest-dated observation wins; same-day ties take the highest value. */
export function currentMeter(observations: readonly MeterObservation[]): MeterObservation | null {
  let best: MeterObservation | null = null;
  for (const o of observations) {
    if (!best || o.date > best.date || (o.date === best.date && o.value > best.value)) best = o;
  }
  return best;
}

export type MeterCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly direction: 'below-earlier' | 'above-later'; readonly conflict: MeterObservation };

/**
 * Meters only count up. A new value lower than one recorded on or before its date (or higher than
 * one recorded after it) needs the owner's explicit confirmation, e.g. after a gauge replacement.
 * `excludeId` skips the record being edited.
 */
export function checkMeterOrder(
  candidate: { readonly date: DateKey; readonly value: number },
  observations: readonly MeterObservation[],
  excludeId?: string,
): MeterCheck {
  let earlierMax: MeterObservation | null = null;
  let laterMin: MeterObservation | null = null;
  for (const o of observations) {
    if (o.id === excludeId) continue;
    if (o.date <= candidate.date) {
      if (!earlierMax || o.value > earlierMax.value) earlierMax = o;
    } else if (!laterMin || o.value < laterMin.value) {
      laterMin = o;
    }
  }
  if (earlierMax && candidate.value < earlierMax.value) return { ok: false, direction: 'below-earlier', conflict: earlierMax };
  if (laterMin && candidate.value > laterMin.value) return { ok: false, direction: 'above-later', conflict: laterMin };
  return { ok: true };
}

export function describeMeterConflict(check: MeterCheck, meter: Meter, unit: DistanceUnit): string | null {
  if (check.ok) return null;
  const u = meterUnit(meter, unit);
  const c = check.conflict;
  const where = c.source === 'service' ? 'a service entry' : 'a reading';
  return check.direction === 'below-earlier'
    ? `${METER_LABELS[meter]} would go backwards: ${where} on ${c.date} shows ${formatWhole(c.value)} ${u}.`
    : `${METER_LABELS[meter]} would be higher than ${where} on a later date (${c.date}, ${formatWhole(c.value)} ${u}).`;
}
