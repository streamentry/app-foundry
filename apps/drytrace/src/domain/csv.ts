/** CSV drying log and equipment log. Every cell is guarded against spreadsheet formula injection. */
import { equipmentDays, readingDays } from './drying.ts';
import { EQUIPMENT_LABELS, formatTenths, type Equipment, type Job, type Point, type Reading, type Room } from './model.ts';
import type { DateKey } from './dates.ts';

/** Cells starting with = + - @ tab or CR get a leading apostrophe so spreadsheets read them as text. */
export function csvCell(value: string): string {
  const guarded = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}

export const READINGS_HEADER = [
  'Job', 'Address', 'Loss date', 'Category label', 'Class label', 'Job state', 'Room', 'Material', 'Location',
  'Meter mode', 'Goal', 'Date', 'Drying day', 'Reading', 'At or below goal', 'Recorded at', 'Edited at', 'First value',
] as const;

export const EQUIPMENT_HEADER = [
  'Job', 'Address', 'Unit type', 'Unit ID', 'Room', 'Placed', 'Removed', 'Days (inclusive)', 'Still on site',
] as const;

export interface LogData {
  readonly jobs: readonly Job[];
  readonly rooms: readonly Room[];
  readonly points: readonly Point[];
  readonly readings: readonly Reading[];
  readonly equipment: readonly Equipment[];
}

const toCsv = (rows: readonly (readonly string[])[]): string => rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

function jobState(job: Job): string {
  if (job.closedOn === null) return 'Active';
  return job.closedEarly ? `Closed ${job.closedOn} (early, points above goal)` : `Closed ${job.closedOn}`;
}

export function readingsCSV(data: LogData): string {
  const rows: string[][] = [[...READINGS_HEADER]];
  for (const job of data.jobs) {
    const days = new Map(readingDays(data.readings, job.id).map((d) => [d.date, d.day]));
    for (const room of data.rooms.filter((r) => r.jobId === job.id).sort((a, b) => a.position - b.position)) {
      for (const point of data.points.filter((p) => p.roomId === room.id).sort((a, b) => a.position - b.position)) {
        const own = data.readings.filter((r) => r.pointId === point.id).sort((a, b) => a.date.localeCompare(b.date));
        for (const r of own) {
          rows.push([
            job.name, job.address, job.lossDate, job.categoryLabel, job.classLabel, jobState(job), room.name,
            point.material, point.location, point.mode, point.goalTenths === null ? '' : formatTenths(point.goalTenths),
            r.date, String(days.get(r.date) ?? ''), formatTenths(r.tenths),
            point.goalTenths === null ? '' : r.tenths <= point.goalTenths ? 'Yes' : 'No',
            r.recordedAt, r.editedAt ?? '', r.originalTenths === null ? '' : formatTenths(r.originalTenths),
          ]);
        }
      }
    }
  }
  return toCsv(rows);
}

export function equipmentCSV(data: LogData, today: DateKey): string {
  const rows: string[][] = [[...EQUIPMENT_HEADER]];
  const roomName = new Map(data.rooms.map((r) => [r.id, r.name]));
  for (const job of data.jobs) {
    const items = data.equipment.filter((e) => e.jobId === job.id)
      .sort((a, b) => a.placedOn.localeCompare(b.placedOn) || a.id.localeCompare(b.id));
    for (const e of items) {
      rows.push([
        job.name, job.address, EQUIPMENT_LABELS[e.kind], e.label, e.roomId ? (roomName.get(e.roomId) ?? '') : '',
        e.placedOn, e.removedOn ?? '', String(equipmentDays(e, today)), e.removedOn === null ? 'Yes' : 'No',
      ]);
    }
  }
  return toCsv(rows);
}
