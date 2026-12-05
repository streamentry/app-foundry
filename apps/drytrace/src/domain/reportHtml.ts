/** Printable drying log for one job (HTML for the system print engine). Every interpolated string is escaped. */
import type { DateKey } from './dates.ts';
import {
  describeDay, describeProgress, equipmentDays, equipmentFormula, equipmentTotals, readingDays, STATUS_WORD,
  type JobSummary, type PointSummary,
} from './drying.ts';
import { EQUIPMENT_LABELS, formatTenths, type Reading } from './model.ts';

export const REPORT_DATE_COLUMNS = 10;

export function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const STYLE = `
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #0F2224; margin: 24px; font-size: 11px; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 14px; margin: 18px 0 6px; border-bottom: 2px solid #0F2224; padding-bottom: 2px; }
  h3 { font-size: 12px; margin: 10px 0 4px; } p { margin: 2px 0; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 8px; page-break-inside: avoid; }
  th, td { border: 1px solid #8FA7A5; padding: 3px 5px; text-align: start; font-variant-numeric: tabular-nums; }
  th { background: #DDEAE8; } .muted { color: #465B5D; } .note { margin-top: 14px; font-size: 10px; color: #465B5D; }
`;

function chunk<T>(items: readonly T[], size: number): readonly (readonly T[])[] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function pointCell(s: PointSummary): string {
  const where = s.point.location ? `${s.point.material}, ${s.point.location}` : s.point.material;
  return esc(where);
}

function readingCell(readings: readonly Reading[], date: DateKey): string {
  const r = readings.find((x) => x.date === date);
  if (!r) return '<td>–</td>';
  return `<td>${esc(formatTenths(r.tenths))}${r.editedAt ? ' *' : ''}</td>`;
}

function roomTables(rooms: JobSummary['rooms'], days: readonly { date: DateKey; day: number }[]): string {
  const groups = days.length === 0 ? [[]] : chunk(days, REPORT_DATE_COLUMNS);
  return rooms.map(({ room, points }) => {
    const tables = groups.map((group, gi) => {
      const last = gi === groups.length - 1;
      const head = group.map((d) => `<th>Day ${d.day}<br>${esc(d.date)}</th>`).join('');
      const rows = points.map((s) => `<tr><td>${pointCell(s)}</td><td>${esc(s.point.mode)}</td>`
        + `<td>${s.point.goalTenths === null ? '–' : esc(formatTenths(s.point.goalTenths))}</td>`
        + `${group.map((d) => readingCell(s.readings, d.date)).join('')}${last ? `<td>${esc(STATUS_WORD[s.status])}</td>` : ''}</tr>`).join('');
      return `<table><tr><th>Point</th><th>Mode</th><th>Goal</th>${head}${last ? '<th>Status</th>' : ''}</tr>${rows}</table>`;
    }).join('');
    return `<h3>${esc(room.name)}</h3>${points.length === 0 ? '<p class="muted">No moisture points in this room.</p>' : tables}`;
  }).join('');
}

function equipmentSection(s: JobSummary, today: DateKey): string {
  if (s.equipment.length === 0) return '<p class="muted">No equipment recorded.</p>';
  const names = new Map(s.rooms.map((r) => [r.room.id, r.room.name]));
  const rows = s.equipment.map((e) => `<tr><td>${esc(EQUIPMENT_LABELS[e.kind])}</td><td>${esc(e.label)}</td>`
    + `<td>${esc(e.roomId ? (names.get(e.roomId) ?? '') : '')}</td><td>${esc(e.placedOn)}</td><td>${esc(e.removedOn ?? 'on site')}</td>`
    + `<td>${equipmentDays(e, today)}</td><td>${esc(equipmentFormula(e, today))}</td></tr>`).join('');
  const totals = equipmentTotals(s.equipment, today)
    .map((t) => `${esc(EQUIPMENT_LABELS[t.kind])}: ${t.units} ${t.units === 1 ? 'unit' : 'units'}, ${t.days} equipment-days`).join(' · ');
  return `<table><tr><th>Type</th><th>Unit ID</th><th>Room</th><th>Placed</th><th>Removed</th><th>Days</th><th>Formula</th></tr>${rows}</table><p>${totals}</p>`;
}

function editNotes(s: JobSummary): string {
  const edits = s.rooms.flatMap((r) => r.points).flatMap((p) => p.readings
    .filter((r) => r.editedAt !== null && r.originalTenths !== null)
    .map((r) => `<li>${pointCell(p)}, ${esc(r.date)}: first value ${esc(formatTenths(r.originalTenths ?? 0))}, now ${esc(formatTenths(r.tenths))} (edited ${esc(r.editedAt ?? '')})</li>`));
  return edits.length === 0 ? '' : `<p>* Edited after first save:</p><ul>${edits.join('')}</ul>`;
}

export function reportHtml(s: JobSummary, readings: readonly Reading[], today: DateKey, generatedAt: string): string {
  const { job } = s;
  const state = job.closedOn ? `Closed ${job.closedOn}${job.closedEarly ? ' (early, with points above goal)' : ''}` : 'Active';
  const labels = [job.categoryLabel, job.classLabel].filter(Boolean).map(esc).join(' · ');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(job.name)} drying log</title><style>${STYLE}</style></head><body>
<h1>Drying log: ${esc(job.name)}</h1>
<p>${esc(job.address)}</p>
<p>Loss date ${esc(job.lossDate)}${labels ? ` · ${labels}` : ''} · ${esc(state)}</p>
<p>${esc(describeDay(s))} · ${esc(describeProgress(s))}</p>
${job.notes ? `<p class="muted">${esc(job.notes)}</p>` : ''}
<h2>Moisture readings</h2>
${roomTables(s.rooms, readingDays(readings, job.id))}
${editNotes(s)}
<h2>Equipment</h2>
${equipmentSection(s, today)}
<p class="note">Readings are the values the user typed from their own meter, in the meter mode named for each point. Goals are the user's own dry reference readings. Modes are not comparable across points. This is a record of entries, not an inspection or standards report. Generated ${esc(generatedAt)}.</p>
</body></html>`;
}
