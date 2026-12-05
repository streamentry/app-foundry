/** CSV exports. Every cell passes through csvCell, which neutralises spreadsheet formulas. */
import type { DateKey } from './dates.ts';
import { PRIORITY_LABELS, UNIT_TYPE_LABELS, type Building, type Finding, type Task, type Unit, type Visit } from './model.ts';
import { STATUS_WORD, taskState } from './route.ts';
import { csvRows } from './text.ts';

export const VISIT_HEADER = ['Date', 'Building', 'Unit', 'Call-back', 'Tasks completed', 'Work notes', 'Findings raised'] as const;
export const TASK_HEADER = ['Building', 'Unit', 'Task', 'Interval (months)', 'Last done', 'Next due', 'Status'] as const;
export const FINDING_HEADER = ['Building', 'Unit', 'Opened', 'Priority', 'Red-tagged / out of service (as recorded)', 'Status', 'Closed', 'Finding', 'Resolution'] as const;

interface Lookup {
  readonly building: (id: string) => Building | undefined;
  readonly unit: (id: string) => Unit | undefined;
}

function lookups(buildings: readonly Building[], units: readonly Unit[]): Lookup {
  const b = new Map(buildings.map((x) => [x.id, x]));
  const u = new Map(units.map((x) => [x.id, x]));
  return { building: (id) => b.get(id), unit: (id) => u.get(id) };
}

export function visitsToCSV(
  buildings: readonly Building[], units: readonly Unit[], visits: readonly Visit[], findings: readonly Finding[],
): string {
  const look = lookups(buildings, units);
  const rows: string[][] = [[...VISIT_HEADER]];
  const sorted = [...visits].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const v of sorted) {
    const raised = findings.filter((f) => f.visitId === v.id).map((f) => f.description).join('; ');
    rows.push([
      v.date, look.building(v.buildingId)?.name ?? '', look.unit(v.unitId)?.designation ?? '', v.callback ? 'Yes' : 'No',
      v.completed.map((c) => c.name).join('; '), v.notes, raised,
    ]);
  }
  return csvRows(rows);
}

export function tasksToCSV(
  buildings: readonly Building[], units: readonly Unit[], tasks: readonly Task[], today: DateKey,
): string {
  const look = lookups(buildings, units);
  const rows: string[][] = [[...TASK_HEADER]];
  const sorted = tasks.map((t) => ({ t, u: look.unit(t.unitId) })).filter((x): x is { t: Task; u: Unit } => x.u !== undefined)
    .sort((a, b) => (look.building(a.u.buildingId)?.name ?? '').localeCompare(look.building(b.u.buildingId)?.name ?? '')
      || a.u.designation.localeCompare(b.u.designation, undefined, { numeric: true }) || a.t.name.localeCompare(b.t.name));
  for (const { t, u } of sorted) {
    const state = taskState(t, today);
    rows.push([
      look.building(u.buildingId)?.name ?? '', `${u.designation} (${UNIT_TYPE_LABELS[u.type]})`, t.name, String(t.intervalMonths),
      t.lastDone ?? '', state.nextDue ?? '', STATUS_WORD[state.status],
    ]);
  }
  return csvRows(rows);
}

export function findingsToCSV(buildings: readonly Building[], units: readonly Unit[], findings: readonly Finding[]): string {
  const look = lookups(buildings, units);
  const rows: string[][] = [[...FINDING_HEADER]];
  const sorted = [...findings].sort((a, b) => a.openedOn.localeCompare(b.openedOn) || a.id.localeCompare(b.id));
  for (const f of sorted) {
    rows.push([
      look.building(f.buildingId)?.name ?? '', look.unit(f.unitId)?.designation ?? '', f.openedOn, PRIORITY_LABELS[f.priority],
      f.redTagged ? 'Yes' : 'No', f.closedOn ? 'Closed' : 'Open', f.closedOn ?? '', f.description, f.resolution,
    ]);
  }
  return csvRows(rows);
}
