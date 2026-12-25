import { servesWords } from './chart.ts';
import { costFigure } from './cost.ts';
import { aboutLine, HEAD_WORDS, PART_WORDS, stationOf, TROUBLE_WORDS, viewName } from './say.ts';
import { sayLength, type Length, type System } from './tape.ts';
import type { Place, Tape, Trouble, Yard } from './types.ts';

/** Signs that make a spreadsheet calculate, also as full-width letters, behind anything invisible. */
const FORMULA = /^[\p{C}\p{Z}\s]*[=+\-@|%\uFF1D\uFF0B\uFF0D\uFF20]/u;
/** Words somebody typed. An apostrophe in front keeps them words. */
const typed = (text: string): string => cell(FORMULA.test(text) ? `'${text}` : text);
const cell = (text: string): string =>
  /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
const table = (lines: readonly (readonly string[])[]): string =>
  lines.map((l) => `${l.join(',')}\r\n`).join('');

const FLAG_HEADS = [
  'Station',
  'Station name',
  'Kind',
  'Name',
  'View',
  'Across %',
  'Down %',
  'Problem',
  'Problem since',
  'Problem note',
  'First tape',
  'First point',
  'Second tape',
  'Second point',
  'Between points',
  'Depth',
  'Note',
  'Added',
];

/** Every head and every buried part, one line each. */
export function flagTable(y: Yard, system: System): string {
  const place = (at: Place | null): readonly string[] =>
    at === null ? ['', '', ''] : [typed(viewName(y, at.view)), `${at.u / 100}`, `${at.v / 100}`];
  const trouble = (t: Trouble | null): readonly string[] =>
    t === null ? ['', '', ''] : [TROUBLE_WORDS[t.what], t.since, typed(t.note)];
  const length = (l: Length | null): string => (l === null ? '' : cell(sayLength(l, system)));
  const tape = (t: Tape | null): readonly string[] =>
    t === null ? ['', ''] : [length(t.length), typed(t.from)];

  const heads = y.heads.map((h) => {
    const s = stationOf(y, h.station);
    return [
      String(s?.no ?? ''),
      typed(s?.name ?? ''),
      h.head === null ? 'head' : HEAD_WORDS[h.head],
      '',
      ...place(h.at),
      ...trouble(h.trouble),
      ...['', '', '', '', '', ''],
      typed(h.note),
      h.addedOn,
    ];
  });
  const parts = y.parts.map((p) => [
    servesWords(y, p)
      .replace(/^Stations? /, '')
      .replaceAll(',', ''),
    '',
    PART_WORDS[p.part],
    typed(p.name),
    ...place(p.at),
    ...trouble(p.trouble),
    ...tape(p.first),
    ...tape(p.second),
    length(p.between),
    length(p.depth),
    typed(p.note),
    p.addedOn,
  ]);
  return table([FLAG_HEADS, ...heads, ...parts]);
}

const REPAIR_HEADS = ['Date', 'About', 'Done', 'Part', 'Cost', 'Problem fixed'];

export const repairTable = (y: Yard): string =>
  table([
    REPAIR_HEADS,
    ...[...y.repairs]
      .sort((a, b) => a.on.localeCompare(b.on))
      .map((r) => [
        r.on,
        typed(aboutLine(y, r.about)),
        typed(r.did),
        typed(r.part),
        r.cost === null ? '' : costFigure(r.cost),
        r.closed === null ? '' : TROUBLE_WORDS[r.closed],
      ]),
  ]);
