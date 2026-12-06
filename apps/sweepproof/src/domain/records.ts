import { assertDateKey } from './dates.ts';
import { makeArea, makeSite, makeTask } from './sites.ts';
import { RESULT_STATES, SKIP_REASONS, type Addendum, type Area, type ResultState, type Site, type SkipReason, type Task, type TaskResult, type Visit } from './types.ts';
import { cleanId, cleanInt, cleanText, expectArray, expectRecord } from './validate.ts';
import { minutesBetween } from './visits.ts';

const MAX_EPOCH = 8_640_000_000_000_000;
const MAX_RESULTS = 500;
const MAX_ADDENDA = 200;

function parseResult(raw: unknown): TaskResult {
  const r = expectRecord(raw, 'Task result');
  const state = r.state as ResultState;
  if (!RESULT_STATES.includes(state)) throw new RangeError('Task result has an unknown state');
  const reason = r.skipReason === null ? null : (r.skipReason as SkipReason);
  if (reason !== null && !SKIP_REASONS.includes(reason)) throw new RangeError('Task result has an unknown skip reason');
  const note = cleanText(r.note, 'Result note', 200, state === 'issue');
  if ((state === 'skipped') !== (reason !== null)) throw new RangeError('A skip reason belongs to skipped tasks only');
  return {
    taskId: cleanId(r.taskId, 'Task id'),
    areaName: cleanText(r.areaName, 'Area name', 80, true),
    taskName: cleanText(r.taskName, 'Task name', 120, true),
    position: cleanInt(r.position, 'Result position', 0, 10_000),
    state, skipReason: reason, note,
  };
}

function parseAddendum(raw: unknown, visitId: string): Addendum {
  const a = expectRecord(raw, 'Addendum');
  if (a.visitId !== visitId) throw new RangeError('Addendum belongs to another visit');
  return {
    id: cleanId(a.id, 'Addendum id'), visitId,
    text: cleanText(a.text, 'Addendum', 500, true),
    at: cleanInt(a.at, 'Addendum time', 0, MAX_EPOCH),
  };
}

/** Strictly validates one visit, including closed/void consistency. Throws RangeError on anything malformed. */
export function parseVisit(raw: unknown): Visit {
  const v = expectRecord(raw, 'Visit');
  const id = cleanId(v.id, 'Visit id');
  const startedAt = cleanInt(v.startedAt, 'Start time', 0, MAX_EPOCH);
  const endedAt = v.endedAt === null ? null : cleanInt(v.endedAt, 'End time', 0, MAX_EPOCH);
  const durationMinutes = v.durationMinutes === null ? null : cleanInt(v.durationMinutes, 'Duration', 0, 10_000_000);
  if (endedAt === null) {
    if (durationMinutes !== null) throw new RangeError('An open visit cannot have a duration');
  } else if (endedAt < startedAt || durationMinutes !== minutesBetween(startedAt, endedAt)) {
    throw new RangeError('Visit times and duration disagree');
  }
  const voidReason = v.voidReason === null ? null : cleanText(v.voidReason, 'Void reason', 200, true);
  const voidedAt = v.voidedAt === null ? null : cleanInt(v.voidedAt, 'Void time', 0, MAX_EPOCH);
  if ((voidReason === null) !== (voidedAt === null)) throw new RangeError('A void visit needs both a reason and a time');
  const results = expectArray(v.results, 'Results', MAX_RESULTS).map(parseResult);
  const addenda = expectArray(v.addenda, 'Addenda', MAX_ADDENDA).map((a) => parseAddendum(a, id));
  if (endedAt === null && addenda.length > 0) throw new RangeError('An open visit cannot have addenda');
  return {
    id, siteId: cleanId(v.siteId, 'Site id'), date: assertDateKey(v.date, 'Visit date'),
    cleaner: cleanText(v.cleaner, 'Cleaner name', 80), startedAt, endedAt, durationMinutes,
    notes: cleanText(v.notes, 'Notes', 2000), voidReason, voidedAt, results, addenda,
  };
}

export interface Collections {
  readonly sites: readonly Site[];
  readonly areas: readonly Area[];
  readonly tasks: readonly Task[];
  readonly visits: readonly Visit[];
}

function uniqueIds(label: string, ids: readonly string[]): void {
  if (new Set(ids).size !== ids.length) throw new RangeError(`${label} contains duplicate ids`);
}

/** Validates the whole collection and every foreign key. Returns normalised copies or throws. */
export function validateCollections(input: {
  sites: readonly unknown[]; areas: readonly unknown[]; tasks: readonly unknown[]; visits: readonly unknown[];
}): Collections {
  const sites = input.sites.map((s) => makeSite(expectRecord(s, 'Site') as unknown as Site));
  const areas = input.areas.map((a) => makeArea(expectRecord(a, 'Area') as unknown as Area));
  const tasks = input.tasks.map((t) => makeTask(expectRecord(t, 'Task') as unknown as Task));
  const visits = input.visits.map(parseVisit);
  uniqueIds('Sites', sites.map((s) => s.id));
  uniqueIds('Areas', areas.map((a) => a.id));
  uniqueIds('Tasks', tasks.map((t) => t.id));
  uniqueIds('Visits', visits.map((v) => v.id));
  uniqueIds('Addenda', visits.flatMap((v) => v.addenda.map((a) => a.id)));
  const siteIds = new Set(sites.map((s) => s.id));
  const areaSite = new Map(areas.map((a) => [a.id, a.siteId] as const));
  for (const a of areas) if (!siteIds.has(a.siteId)) throw new RangeError('An area points to a missing site');
  for (const t of tasks) {
    if (!areaSite.has(t.areaId)) throw new RangeError('A task points to a missing area');
    if (areaSite.get(t.areaId) !== t.siteId) throw new RangeError('A task and its area belong to different sites');
  }
  for (const v of visits) if (!siteIds.has(v.siteId)) throw new RangeError('A visit points to a missing site');
  return { sites, areas, tasks, visits };
}
