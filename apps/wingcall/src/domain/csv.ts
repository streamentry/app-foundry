import { clock, clockAt, length } from './clock.ts';
import { minuteOf } from './days.ts';
import { report } from './report.ts';
import { buildTimeline } from './timeline.ts';
import { isAct, type House, type Recital } from './types.ts';
import { BREAK_NAMES, NEED_NAMES, itemName, setupName } from './words.ts';

/**
 * One cell, RFC 4180. Text that a spreadsheet would run as a formula gets an apostrophe in front, also when blanks, a tab or
 * a line break come first, and also for the wide forms of the signs.
 */
export function cell(text: string): string {
  const safe = /^\s*[=+\-@＝＋－＠]/.test(text) || /^[\t\r]/.test(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
const table = (rows: readonly (readonly string[])[]): string =>
  rows.map((r) => `${r.map(cell).join(',')}\r\n`).join('');

const HEAD = [
  'No.',
  'Kind',
  'Start',
  'Length',
  'Performers',
  'Accompanist',
  'Piece',
  'Composer',
  'Setup',
  'Needs',
  'Change before',
  'Level',
  'Pinned',
];

/** The whole running order with its planned times. An unknown length is an empty cell. */
export function programmeCsv(r: Recital, house: House, h24: boolean): string {
  const rows = buildTimeline(r.items, house).rows.map(({ item, at, change }, i) => {
    const start = clock(clockAt(r.start, at, 'start'), h24);
    const place = [String(i + 1), isAct(item) ? 'Act' : BREAK_NAMES[item.kind], start];
    const long = item.seconds === null ? '' : length(item.seconds);
    if (!isAct(item))
      return [...place, long, '', '', item.title, '', '', '', length(change.seconds), '', ''];
    return [
      ...place,
      long,
      item.performers.join('; '),
      item.accompanist,
      item.piece,
      item.composer,
      setupName(house, item.setupId),
      item.needs.map((n) => NEED_NAMES[n]).join('; '),
      length(change.seconds),
      item.level === null ? '' : String(item.level),
      item.pinned ? 'yes' : '',
    ];
  });
  return table([HEAD, ...rows]);
}

export function reportCsv(r: Recital, h24: boolean): string {
  const at = (ms: number | null): string => (ms === null ? '' : clock(minuteOf(new Date(ms)), h24));
  const items = new Map(r.items.map((i) => [i.id, i]));
  const rows = (report(r)?.rows ?? []).map((x, i) => {
    const item = items.get(x.itemId);
    return [
      String(i + 1),
      item ? itemName(item) : '',
      item && isAct(item) ? item.piece : '',
      at(x.plannedAt),
      at(x.startedAt),
      length(x.planned),
      x.actual === null ? '' : length(x.actual),
      x.skipped ? 'yes' : '',
    ];
  });
  return table([
    [
      'No.',
      'Who',
      'Piece',
      'Planned start',
      'Actual start',
      'Planned length',
      'Actual length',
      'Skipped',
    ],
    ...rows,
  ]);
}
