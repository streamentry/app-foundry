import type { Addendum, Area, ResultState, Site, SkipReason, Task, TaskResult, Visit } from '../domain/index.ts';

export type SiteRow = {
  id: string; name: string; address: string; contact_name: string; contact_phone: string; contact_email: string;
  weekdays: number; window_start: number | null; window_end: number | null; start_date: string;
};
export type AreaRow = { id: string; site_id: string; name: string; position: number };
export type TaskRow = { id: string; site_id: string; area_id: string; name: string; position: number };
export type VisitRow = {
  id: string; site_id: string; date: string; cleaner: string; started_at: number; ended_at: number | null;
  duration_minutes: number | null; notes: string; void_reason: string | null; voided_at: number | null;
};
export type ResultRow = {
  visit_id: string; task_id: string; position: number; area_name: string; task_name: string;
  state: ResultState; skip_reason: SkipReason | null; note: string;
};
export type AddendumRow = { id: string; visit_id: string; text: string; at: number };

export const SITE_COLUMNS = 'id, name, address, contact_name, contact_phone, contact_email, weekdays, window_start, window_end, start_date';

export const toSite = (r: SiteRow): Site => ({
  id: r.id, name: r.name, address: r.address, contactName: r.contact_name, contactPhone: r.contact_phone,
  contactEmail: r.contact_email, weekdays: r.weekdays, windowStart: r.window_start, windowEnd: r.window_end, startDate: r.start_date,
});
export const toArea = (r: AreaRow): Area => ({ id: r.id, siteId: r.site_id, name: r.name, position: r.position });
export const toTask = (r: TaskRow): Task => ({ id: r.id, siteId: r.site_id, areaId: r.area_id, name: r.name, position: r.position });
export const toResult = (r: ResultRow): TaskResult => ({
  taskId: r.task_id, areaName: r.area_name, taskName: r.task_name, position: r.position,
  state: r.state, skipReason: r.skip_reason, note: r.note,
});
export const toAddendum = (r: AddendumRow): Addendum => ({ id: r.id, visitId: r.visit_id, text: r.text, at: r.at });
export const toVisit = (r: VisitRow, results: readonly TaskResult[], addenda: readonly Addendum[]): Visit => ({
  id: r.id, siteId: r.site_id, date: r.date, cleaner: r.cleaner, startedAt: r.started_at, endedAt: r.ended_at,
  durationMinutes: r.duration_minutes, notes: r.notes, voidReason: r.void_reason, voidedAt: r.voided_at, results, addenda,
});

export function groupBy<T>(rows: readonly T[], key: (row: T) => string): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const row of rows) {
    const k = key(row);
    const list = out.get(k);
    if (list) list.push(row);
    else out.set(k, [row]);
  }
  return out;
}
