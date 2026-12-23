import type { ChecklistItem, ChecklistTick } from './checklist.ts';
import { dateKey, type DateKey } from './dates.ts';
import { groupByDay, recheckIndex } from './log.ts';
import type { TFn } from './messages.ts';
import { isOut, READING_STATUS_KEYS, type Reading } from './readings.ts';
import { formatTemp, type TempScale } from './temperature.ts';
import { describeLimits, type HoldUnit } from './units.ts';

export interface ReportInput {
  readonly from: DateKey;
  readonly to: DateKey;
  readonly kitchen: string;
  readonly units: readonly HoldUnit[];
  readonly readings: readonly Reading[];
  /** Rechecks logged after the range, so its last readings are not reported as unchecked. */
  readonly linked?: readonly Reading[];
  readonly ticks: readonly ChecklistTick[];
  readonly items: readonly ChecklistItem[];
  readonly scale: TempScale;
  readonly t: TFn;
  readonly language: string;
  readonly rtl: boolean;
  readonly formatDate: (key: DateKey) => string;
  readonly formatTime: (ms: number) => string;
}

const ENTITIES: Readonly<Record<string, string>> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Everything a person typed goes through this before it reaches the page. */
export const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);

const STYLE = `
@page{margin:14mm}
*{box-sizing:border-box}
body{font:11px/1.45 -apple-system,Roboto,"Noto Sans",sans-serif;color:#101b26;margin:0;-webkit-print-color-adjust:exact}
h1{font-size:22px;margin:0 0 2px}
h2{font-size:14px;margin:18px 0 4px;page-break-after:avoid;break-after:avoid}
p{margin:0}
.sub{color:#475665}
.totals{display:flex;gap:10px;margin:14px 0 4px}
.totals div{flex:1;background:#eef3f8;border-radius:8px;padding:8px 10px}
.totals b{display:block;font-size:18px}
.totals .bad b{color:#ae2328}
.keep,.r{page-break-inside:avoid;break-inside:avoid}
.r{display:flex;flex-wrap:wrap;gap:2px 8px;padding:4px 0;border-bottom:.5px solid #c2ceda}
.r>div{flex:0 0 auto;overflow-wrap:anywhere}
.r .time{width:12%}.r .unit{flex:1 1 0}.r .temp{width:12%}.r .lim{width:20%}.r .stat{width:16%}.r .who{width:9%;text-align:end}
.r .more{flex:1 0 100%;padding-inline-start:calc(12% + 8px)}
.head{color:#475665;font-weight:600}
.time,.temp{font-variant-numeric:tabular-nums}
.out{color:#ae2328;font-weight:700}
.sign{display:flex;gap:24px;margin-top:40px;page-break-inside:avoid;break-inside:avoid}
.sign div{flex:1;border-top:1px solid #101b26;padding-top:4px;color:#475665}
.foot{margin-top:18px;color:#475665}`;

type Cell = readonly [kind: string, html: string];
/** One printed line. Rows are flex boxes, not table rows, because iOS splits a table row across pages. */
const line = (cells: readonly Cell[], extra = ''): string => `<div class="r${extra}">${cells.map(([kind, html]) => `<div class="${kind}">${html}</div>`).join('')}</div>`;

/**
 * The printable log for a date range: totals, every reading by day with its action and recheck, and finished tasks.
 * It repeats what was entered and says so; it makes no compliance claim.
 */
export function buildReportHtml(input: ReportInput): string {
  const { t, units, scale } = input;
  const inRange = (key: DateKey): boolean => key >= input.from && key <= input.to;
  const readings = input.readings.filter((r) => inRange(dateKey(new Date(r.takenAt))));
  const ticks = input.ticks.filter((k) => inRange(k.date));
  const rechecks = recheckIndex([...input.readings, ...(input.linked ?? [])]);
  const unitById = new Map(units.map((u) => [u.id, u]));
  const itemById = new Map(input.items.map((i) => [i.id, i.name]));
  const temp = (tenths: number): string => `<bdi>${escapeHtml(formatTemp(tenths, scale).replace('-', '\u2212'))}</bdi>`;
  const text = (key: Parameters<TFn>[0], vars?: Parameters<TFn>[1]): string => escapeHtml(t(key, vars));

  const row = (r: Reading): string => {
    const out = isOut(r.status);
    const recheck = rechecks.get(r.id);
    const limits = describeLimits({ minTenths: r.bandMin, maxTenths: r.bandMax }, (v) => formatTemp(v, scale).replace('-', '\u2212'), t);
    const detail = [
      ...(r.action ? [escapeHtml(r.action)] : []),
      ...(r.note ? [escapeHtml(r.note)] : []),
      ...(out ? [recheck ? text('log.rechecked', { time: input.formatTime(recheck.takenAt), temp: formatTemp(recheck.tenths, scale).replace('-', '\u2212') }) : text('log.noRecheck')] : []),
    ].join(' · ');
    const bad = out ? ' out' : '';
    return line([
      ['time', escapeHtml(input.formatTime(r.takenAt))], ['unit', escapeHtml(unitById.get(r.unitId)?.name ?? t('log.unitRemoved'))],
      [`temp${bad}`, temp(r.tenths)], ['lim', escapeHtml(limits)], [`stat${bad}`, text(READING_STATUS_KEYS[r.status])], ['who', escapeHtml(r.initials)],
      ...(detail ? [['more', detail] as const] : []),
    ]);
  };
  const head = line([
    ['time', text('report.time')], ['unit', text('nav.unit')], ['temp', text('report.reading')], ['lim', text('report.limits')],
    ['stat', text('report.status')], ['who', text('field.initials')],
  ], ' head');
  const task = (k: ChecklistTick): string => line([
    ['time', escapeHtml(input.formatTime(k.doneAt))], ['unit', `&#10003; ${escapeHtml(itemById.get(k.itemId) ?? t('summary.taskRemoved'))}`], ['who', escapeHtml(k.initials)],
  ]);
  const days = groupByDay(readings, ticks).reverse().map((day) => {
    const rows = [...(day.readings.length ? [head] : []), ...[...day.readings].reverse().map(row), ...day.ticks.map(task)];
    // The heading, the column names and the first line stay on one page.
    const kept = day.readings.length ? 2 : 1;
    return `<div class="keep"><h2>${escapeHtml(input.formatDate(day.date))}</h2>${rows.slice(0, kept).join('')}</div>${rows.slice(kept).join('')}`;
  }).join('');
  const outCount = readings.filter((r) => isOut(r.status)).length;
  const open = readings.filter((r) => isOut(r.status) && !rechecks.has(r.id)).length;
  const range = input.from === input.to ? input.formatDate(input.from) : `${input.formatDate(input.from)} – ${input.formatDate(input.to)}`;
  const total = (key: Parameters<TFn>[0], n: number, bad = false): string => `<div class="${bad && n > 0 ? 'bad' : ''}"><b>${n}</b>${text(key)}</div>`;
  return `<!doctype html><html lang="${escapeHtml(input.language)}" dir="${input.rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><title>${text('report.title')}</title><style>${STYLE}</style></head><body>`
    + `<h1>${escapeHtml(input.kitchen || t('report.title'))}</h1><p class="sub">${input.kitchen ? `${text('report.title')} · ` : ''}${escapeHtml(range)}</p>`
    + `<div class="totals">${total('history.readings', readings.length)}${total('board.status.out', outCount, true)}${total('log.noRecheck', open, true)}</div>`
    + `${days || `<p>${text('log.empty')}</p>`}`
    + `<div class="sign"><div>${text('report.checkedBy')}</div><div>${text('report.date')}</div></div>`
    + `<p class="foot">${text('report.foot')}</p></body></html>`;
}
