/**
 * Due math. Service items are due by months and/or engine hours — whichever comes first — counted
 * from the most recent logged service. Equipment status comes only from the owner's expiry date.
 */
import { addMonths, daysBetween, type DateKey } from './dates.ts';
import { cumulate, meterPoints, meterState, type MeterState } from './meter.ts';
import type {
  ChecklistItem,
  EquipmentItem,
  MeterReading,
  ServiceEntry,
  ServiceItem,
  Vessel,
} from './vessel.ts';
import { equipmentName, serviceName } from './vessel.ts';
import { plural } from './text.ts';
import { formatHours } from './meter.ts';

export type DueStatus = 'overdue' | 'soon' | 'ahead' | 'none';
export type ExpiryStatus = 'expired' | 'expiring' | 'current';

export const DUE_SOON_DAYS = 30;
/** 10 engine hours, in tenths. */
export const DUE_SOON_TENTHS = 100;
export const EXPIRY_SOON_DAYS = 60;

const SEVERITY: Readonly<Record<DueStatus, number>> = { overdue: 0, soon: 1, ahead: 2, none: 3 };

export function worse(a: DueStatus, b: DueStatus): DueStatus {
  return SEVERITY[a] <= SEVERITY[b] ? a : b;
}

export function dateStatus(due: DateKey | null, today: DateKey): DueStatus {
  if (!due) return 'none';
  const days = daysBetween(today, due);
  if (days < 0) return 'overdue';
  if (days <= DUE_SOON_DAYS) return 'soon';
  return 'ahead';
}

export function hoursStatus(leftTenths: number | null): DueStatus {
  if (leftTenths === null) return 'none';
  if (leftTenths < 0) return 'overdue';
  if (leftTenths <= DUE_SOON_TENTHS) return 'soon';
  return 'ahead';
}

export type HoursGap = 'no-interval' | 'no-hours-at-last' | 'no-service' | null;

export interface ServiceSummary {
  readonly item: ServiceItem;
  readonly last: ServiceEntry | null;
  readonly entryCount: number;
  readonly spentMinor: number;
  readonly dueDate: DateKey | null;
  readonly daysLeft: number | null;
  readonly dateStatus: DueStatus;
  /** Engine hours (tenths) left before the hours interval is reached; negative when past. */
  readonly hoursLeft: number | null;
  /** What the meter will read when the hours interval is reached, when the meter value is known. */
  readonly dueAtMeter: number | null;
  readonly hoursStatus: DueStatus;
  readonly hoursGap: HoursGap;
  readonly status: DueStatus;
  /** Which limit sets the status: the one reached first, or null when neither applies. */
  readonly driver: 'date' | 'hours' | null;
}

export function sortEntries(entries: readonly ServiceEntry[]): ServiceEntry[] {
  return [...entries].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      (b.tenths ?? -1) - (a.tenths ?? -1) ||
      b.id.localeCompare(a.id),
  );
}

export function summarizeService(
  item: ServiceItem,
  entries: readonly ServiceEntry[],
  cumulativeById: ReadonlyMap<string, number>,
  meter: MeterState,
  today: DateKey,
): ServiceSummary {
  const own = sortEntries(entries.filter((e) => e.itemId === item.id));
  const last = own[0] ?? null;
  const dueDate =
    last && item.intervalMonths !== null ? addMonths(last.date, item.intervalMonths) : null;
  const daysLeft = dueDate ? daysBetween(today, dueDate) : null;

  let hoursLeft: number | null = null;
  let hoursGap: HoursGap = null;
  if (item.intervalHours === null) hoursGap = 'no-interval';
  else if (!last) hoursGap = 'no-service';
  else {
    const lastCum = cumulativeById.get(last.id);
    if (lastCum === undefined || meter.cumulative === null) hoursGap = 'no-hours-at-last';
    else hoursLeft = lastCum + item.intervalHours * 10 - meter.cumulative;
  }

  const dStatus = dateStatus(dueDate, today);
  const hStatus = hoursStatus(hoursLeft);
  const status = worse(dStatus, hStatus);
  const driver =
    status === 'none' ? null : SEVERITY[hStatus] < SEVERITY[dStatus] ? 'hours' : 'date';
  return {
    item,
    last,
    entryCount: own.length,
    spentMinor: own.reduce((sum, e) => sum + (e.costMinor ?? 0), 0),
    dueDate,
    daysLeft,
    dateStatus: dStatus,
    hoursLeft,
    dueAtMeter: hoursLeft !== null && meter.display !== null ? meter.display + hoursLeft : null,
    hoursStatus: hStatus,
    hoursGap,
    status,
    driver,
  };
}

export function expiryStatus(expires: DateKey, today: DateKey): ExpiryStatus {
  const days = daysBetween(today, expires);
  if (days < 0) return 'expired';
  if (days <= EXPIRY_SOON_DAYS) return 'expiring';
  return 'current';
}

export interface EquipmentSummary {
  readonly item: EquipmentItem;
  readonly daysLeft: number;
  readonly status: ExpiryStatus;
}

export function summarizeEquipment(
  items: readonly EquipmentItem[],
  today: DateKey,
): EquipmentSummary[] {
  return items
    .map((item) => ({
      item,
      daysLeft: daysBetween(today, item.expires),
      status: expiryStatus(item.expires, today),
    }))
    .sort(
      (a, b) =>
        a.daysLeft - b.daysLeft || equipmentName(a.item).localeCompare(equipmentName(b.item)),
    );
}

export interface VesselSummary {
  readonly vessel: Vessel;
  readonly meter: MeterState;
  readonly services: readonly ServiceSummary[];
  readonly equipment: readonly EquipmentSummary[];
  readonly checklist: { readonly done: number; readonly total: number };
  /** Overdue service items plus expired equipment. */
  readonly attention: number;
  /** Service due soon plus equipment expiring soon. */
  readonly upcoming: number;
}

export interface Records {
  readonly vessels: readonly Vessel[];
  readonly readings: readonly MeterReading[];
  readonly items: readonly ServiceItem[];
  readonly entries: readonly ServiceEntry[];
  readonly equipment: readonly EquipmentItem[];
  readonly checklist: readonly ChecklistItem[];
}

export const EMPTY_RECORDS: Records = {
  vessels: [],
  readings: [],
  items: [],
  entries: [],
  equipment: [],
  checklist: [],
};

function serviceSort(a: ServiceSummary, b: ServiceSummary): number {
  return (
    SEVERITY[a.status] - SEVERITY[b.status] ||
    (a.daysLeft ?? Number.MAX_SAFE_INTEGER) - (b.daysLeft ?? Number.MAX_SAFE_INTEGER) ||
    serviceName(a.item).localeCompare(serviceName(b.item))
  );
}

export function summarizeVessel(vessel: Vessel, records: Records, today: DateKey): VesselSummary {
  const items = records.items.filter((i) => i.vesselId === vessel.id);
  const points = meterPoints(vessel.id, records.readings, records.entries, items);
  const cumulativeById = new Map(cumulate(points).map((p) => [p.id, p.cumulative]));
  const meter = meterState(points);
  const services = items
    .map((item) => summarizeService(item, records.entries, cumulativeById, meter, today))
    .sort(serviceSort);
  const equipment = summarizeEquipment(
    records.equipment.filter((e) => e.vesselId === vessel.id),
    today,
  );
  const list = records.checklist.filter((c) => c.vesselId === vessel.id);
  return {
    vessel,
    meter,
    services,
    equipment,
    checklist: { done: list.filter((c) => c.doneOn !== null).length, total: list.length },
    attention:
      services.filter((s) => s.status === 'overdue').length +
      equipment.filter((e) => e.status === 'expired').length,
    upcoming:
      services.filter((s) => s.status === 'soon').length +
      equipment.filter((e) => e.status === 'expiring').length,
  };
}

export function summarizeFleet(records: Records, today: DateKey): VesselSummary[] {
  return records.vessels.map((v) => summarizeVessel(v, records, today));
}

function dayWords(days: number): string {
  return plural(Math.abs(days), 'day');
}

export function describeDate(s: Pick<ServiceSummary, 'dueDate' | 'daysLeft'>): string | null {
  if (s.dueDate === null || s.daysLeft === null) return null;
  if (s.daysLeft < 0) return `Overdue by ${dayWords(s.daysLeft)}`;
  if (s.daysLeft === 0) return 'Due today';
  if (s.daysLeft === 1) return 'Due tomorrow';
  return `Due in ${dayWords(s.daysLeft)}`;
}

export function describeHours(
  s: Pick<ServiceSummary, 'hoursLeft' | 'dueAtMeter' | 'hoursGap'>,
): string | null {
  if (s.hoursLeft === null) {
    if (s.hoursGap === 'no-hours-at-last') return 'Hours not noted at last service';
    return null;
  }
  const at = s.dueAtMeter !== null ? ` · at ${formatHours(s.dueAtMeter)} h` : '';
  if (s.hoursLeft < 0) return `Over by ${formatHours(-s.hoursLeft)} h${at}`;
  if (s.hoursLeft === 0) return `Due now by hours${at}`;
  return `${formatHours(s.hoursLeft)} h left${at}`;
}

/** One headline for a service item: the limit reached first, or why there is no due point. */
export function headline(s: ServiceSummary): string {
  if (!s.last)
    return s.item.intervalMonths === null && s.item.intervalHours === null
      ? 'No interval set'
      : 'Log the last service to start counting';
  if (s.driver === 'hours') return describeHours(s) ?? '';
  return describeDate(s) ?? describeHours(s) ?? 'No interval set';
}

export function describeExpiry(s: Pick<EquipmentSummary, 'daysLeft'>): string {
  if (s.daysLeft < 0) return `Expired ${dayWords(s.daysLeft)} ago`;
  if (s.daysLeft === 0) return 'Expires today';
  if (s.daysLeft === 1) return 'Expires tomorrow';
  return `Expires in ${dayWords(s.daysLeft)}`;
}

export type NextUp =
  | { readonly kind: 'service'; readonly service: ServiceSummary; readonly others: number }
  | { readonly kind: 'equipment'; readonly equipment: EquipmentSummary; readonly others: number };

type Ranked =
  | { readonly kind: 'service'; readonly tier: number; readonly days: number; readonly name: string; readonly service: ServiceSummary }
  | { readonly kind: 'equipment'; readonly tier: number; readonly days: number; readonly name: string; readonly equipment: EquipmentSummary };

function serviceDays(s: ServiceSummary): number {
  if (s.daysLeft !== null) return s.daysLeft;
  return s.hoursLeft !== null && s.hoursLeft < 0 ? -1 : Number.MAX_SAFE_INTEGER;
}

/** The single most urgent overdue, due-soon, expired or expiring item for a vessel, or null. */
export function nextUp(v: Pick<VesselSummary, 'services' | 'equipment'>): NextUp | null {
  const ranked: Ranked[] = [
    ...v.services
      .filter((s) => s.status === 'overdue' || s.status === 'soon')
      .map((s): Ranked => ({
        kind: 'service',
        tier: s.status === 'overdue' ? 0 : 1,
        days: serviceDays(s),
        name: serviceName(s.item),
        service: s,
      })),
    ...v.equipment
      .filter((e) => e.status === 'expired' || e.status === 'expiring')
      .map((e): Ranked => ({
        kind: 'equipment',
        tier: e.status === 'expired' ? 0 : 1,
        days: e.daysLeft,
        name: equipmentName(e.item),
        equipment: e,
      })),
  ];
  if (ranked.length === 0) return null;
  const [top] = [...ranked].sort(
    (a, b) => a.tier - b.tier || a.days - b.days || a.name.localeCompare(b.name),
  );
  if (!top) return null;
  const others = ranked.length - 1;
  return top.kind === 'service'
    ? { kind: 'service', service: top.service, others }
    : { kind: 'equipment', equipment: top.equipment, others };
}
