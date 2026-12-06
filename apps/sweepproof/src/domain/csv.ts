import { addDays } from './dates.ts';
import { missedDays } from './missed.ts';
import { visitCounts, visitStatus } from './visits.ts';
import type { Site, Visit } from './types.ts';

/** Cells that start with these characters can run as formulas in a spreadsheet, so they get a leading '. */
const FORMULA_START = /^[=+\-@\t\r]/;

export function csvCell(value: string | number | null): string {
  let text = value === null ? '' : String(value);
  if (typeof value === 'string' && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const HEADER = ['Kind', 'Site', 'Date', 'Cleaner', 'Start', 'End', 'Minutes', 'Done', 'Skipped', 'Issues', 'Status', 'Notes'];

const isoTime = (ms: number | null): string => (ms === null ? '' : new Date(ms).toISOString());

/**
 * One row per visit and one row per derived missed day. Times are UTC ISO strings and dates are the
 * local date, so the file reads the same on any device.
 */
export function toCSV(sites: readonly Site[], visits: readonly Visit[], today: string, now: number): string {
  const rows: (string | number | null)[][] = [HEADER];
  const byId = new Map(sites.map((s) => [s.id, s] as const));
  for (const v of visits.slice().sort((a, b) => a.startedAt - b.startedAt)) {
    const site = byId.get(v.siteId);
    const c = visitCounts(v);
    const notes = [v.notes, ...v.addenda.map((a) => `Addendum: ${a.text}`), v.voidReason ? `Void: ${v.voidReason}` : '']
      .filter((n) => n !== '').join(' | ');
    rows.push([
      'visit', site?.name ?? '', v.date, v.cleaner, isoTime(v.startedAt), isoTime(v.endedAt), v.durationMinutes,
      c.done, c.skipped, c.issues, visitStatus(v, now), notes,
    ]);
  }
  for (const site of sites) {
    for (const d of missedDays(site, visits, site.startDate, addDays(today, -1), today)) {
      rows.push(['missed', site.name, d, '', '', '', null, null, null, null, 'missed', '']);
    }
  }
  return `${rows.map((r) => r.map(csvCell).join(',')).join('\r\n')}\r\n`;
}
