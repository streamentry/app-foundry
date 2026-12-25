import { modulesOf, moduleAt, stringIndex, type Module } from './board.ts';
import type { Job } from './types.ts';
import { GEAR, REASON } from './words.ts';

const HEAD = [
  'Type',
  'Face',
  'Row',
  'Column',
  'String',
  'Position',
  'Serial',
  'Make',
  'Model',
  'Day',
  'Reason',
  'Note',
] as const;
const CODES: ReadonlySet<string> = new Set(['Serial', 'String', 'Model', 'Face', 'Make']);
type Line = Partial<Record<(typeof HEAD)[number], string | number>>;

/** Starts a formula in some spreadsheet, also behind blanks or as a wide character. */
// eslint-disable-next-line no-control-regex -- control characters in front of a formula do not stop it.
const FORMULA = /^[\s\u0000-\u001f\u007f]*[=+\-@\uff1d\uff0b\uff0d\uff20]/;
/** Codes that a spreadsheet would show as a shorter number, a power of ten, a time or a date. */
const LOOKS_LIKE_NUMBER = /^(?:0\d+|\d{12,}|\d+(?:\.\d+)?E[+-]?\d+|\d+(?:[-/.:]\d+)+|\d+\.)$/i;
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const LOOKS_LIKE_DATE = new RegExp(
  `^(?:${MONTH}[-/. ]?\\d{1,4}|\\d{1,4}[-/. ]?${MONTH}(?:[-/. ]?\\d{1,4})?)$`,
  'i',
);
const misread = (v: string): boolean => LOOKS_LIKE_NUMBER.test(v) || LOOKS_LIKE_DATE.test(v);

function cell(v: string | number, code: boolean): string {
  if (typeof v === 'number') return String(v);
  const kept = FORMULA.test(v) || (code && misread(v)) ? `'${v}` : v;
  return /[",\r\n]/.test(kept) ? `"${kept.replaceAll('"', '""')}"` : kept;
}

/** Modules in the order somebody would follow the wiring; the ones on no string come after, face by face. */
export function inOrder(job: Job): Module[] {
  const wired = job.strands.flatMap((s) => s.path);
  const loose = new Set(wired);
  return [
    ...wired.flatMap((k) => moduleAt(job, k) ?? []),
    ...modulesOf(job).filter((m) => !loose.has(m.key)),
  ];
}

export function jobCsv(job: Job): string {
  const strings = stringIndex(job);
  const spotLine = ({ key, face, place }: Module): Line => {
    const on = strings.get(key);
    const base = { Face: face.name, Row: place.row + 1, Column: place.col + 1 };
    return on === undefined ? base : { ...base, String: on.strand.label, Position: on.pos };
  };
  const modules = inOrder(job);
  const lines: Line[] = [
    ...modules.map((m) => ({
      Type: 'Module',
      ...spotLine(m),
      Serial: m.spot.serial,
      Note: m.spot.note,
    })),
    ...modules.flatMap((m) =>
      m.spot.swaps.map((s) => ({
        Type: 'Replaced',
        ...spotLine(m),
        Serial: s.old,
        Day: s.day,
        Reason: REASON[s.reason],
        Note: s.note,
      })),
    ),
    ...job.gear.map((g) => ({
      Type: GEAR[g.kind],
      Make: g.make,
      Model: g.model,
      Serial: g.serial,
    })),
  ];
  const rows = lines.map((l) => HEAD.map((h) => cell(l[h] ?? '', CODES.has(h))).join(','));
  return [HEAD.join(','), ...rows].join('\r\n') + '\r\n';
}
