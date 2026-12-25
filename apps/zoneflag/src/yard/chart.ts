import { oneLine } from './change.ts';
import { sayDay } from './day.ts';
import { HEAD_WORDS, partTitle, stationOf, viewName } from './say.ts';
import { sayLength, type System } from './tape.ts';
import { HEAD_KINDS, type Day, type Part, type Tape, type Yard } from './types.ts';

/** The sheet that belongs inside the controller door. Only what the owner recorded; a gap says that it is one. */
export type ChartRow = {
  readonly no: number;
  readonly name: string;
  readonly waters: string;
  readonly heads: string;
  readonly runtime: string;
};
export type ChartPart = { readonly title: string; readonly serves: string; readonly where: string };
export type Chart = { readonly rows: readonly ChartRow[]; readonly parts: readonly ChartPart[] };

/** How many buried parts fit under a full controller on one page. The rest is counted on the sheet. */
export const PARTS_ON_CHART = 16;

function headCount(y: Yard, station: string): string {
  const mine = y.heads.filter((h) => h.station === station);
  if (mine.length === 0) return 'none flagged';
  const unknown = mine.filter((h) => h.head === null).length;
  return [
    ...HEAD_KINDS.map((kind) => ({
      n: mine.filter((h) => h.head === kind).length,
      word: HEAD_WORDS[kind],
    })),
    { n: unknown, word: 'not noted' },
  ]
    .filter(({ n }) => n > 0)
    .map(({ n, word }) => `${n} ${word}`)
    .join(', ');
}

const tapeWords = (tape: Tape | null, system: System): string | null =>
  tape && `${sayLength(tape.length, system)} from ${tape.from}`;

/** "14 ft 3 in from garage corner, 6 ft from driveway edge, 4 in deep" */
export function whereWords(y: Yard, part: Part, system: System): string {
  const known = [
    tapeWords(part.first, system),
    tapeWords(part.second, system),
    part.depth && `${sayLength(part.depth, system)} deep`,
    oneLine(part.note, 80),
  ].filter(Boolean);
  if (known.length > 0) return known.join(', ');
  return part.at === null ? 'not measured yet' : `see picture: ${viewName(y, part.at.view)}`;
}

export function servesWords(y: Yard, part: Part): string {
  const numbers = part.serves.map((id) => stationOf(y, id)?.no ?? '?');
  if (numbers.length === 0) return '';
  return `${numbers.length === 1 ? 'Station' : 'Stations'} ${numbers.join(', ')}`;
}

export const doorChart = (y: Yard, system: System): Chart => ({
  rows: y.stations.map((s) => ({
    no: s.no,
    name: s.name,
    waters: s.waters,
    heads: headCount(y, s.id),
    runtime: s.runtime,
  })),
  parts: y.parts.map((p) => ({
    title: partTitle(p),
    serves: servesWords(y, p),
    where: whereWords(y, p, system),
  })),
});

export function chartText(y: Yard, system: System, today: Day): string {
  const { rows, parts } = doorChart(y, system);
  const stations = rows.map((r) =>
    [`${r.no}  ${r.name || 'No name yet'}`, r.waters, r.heads, r.runtime]
      .filter((line) => line !== '')
      .join('\n   '),
  );
  const buried = parts.map((p) => {
    const serves = p.serves === '' ? '' : ` (${p.serves.toLowerCase()})`;
    return `${p.title}${serves}\n   ${p.where}`;
  });
  return [
    `Sprinkler stations, ${sayDay(today)}`,
    ...(stations.length === 0 ? ['No stations yet'] : stations),
    ...(buried.length === 0 ? [] : ['Buried parts', ...buried]),
  ].join('\n\n');
}
