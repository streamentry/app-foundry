import { CM, INCH } from './grain.ts';
import type { Job, Part } from './job.ts';

export const PART_NAMES: Readonly<Record<Part, string>> = {
  seat: 'Seat',
  back: 'Back',
  arm: 'Arm',
  cushion: 'Cushion',
  band: 'Band',
  wing: 'Wing',
  other: 'Other',
};

/** Spreadsheets run a cell that begins with one of these, also behind blanks, behind letters nobody sees,
 * and in their full-width forms. */
const FORMULA = /^[\s\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u2064]*[=+\-@＝＋－＠]|^[\t\r\n]/;
function cell(text: string): string {
  const safe = FORMULA.test(text) ? `'${text}` : text;
  return /[",;\t\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
const row = (cells: readonly string[]): string => `${cells.map(cell).join(',')}\r\n`;
const yes = (v: boolean): string => (v ? 'yes' : 'no');

/** The worksheet of a job: finished sizes, one line per piece, numbers a spreadsheet can add up. */
export function piecesCsv(job: Job): string {
  const inches = job.ruler === 'inch';
  const size = (grains: number): string =>
    String(Number((grains / (inches ? INCH : CM)).toFixed(4)));
  const head = [
    'Job',
    'Piece',
    'Part',
    'Quantity',
    'Width',
    'Height',
    'Unit',
    'Motif centered',
    'Matched set',
    'May turn',
    'Typical size',
  ];
  return [
    row(head),
    ...job.pieces.map((p) =>
      row([
        job.name,
        p.name,
        PART_NAMES[p.part],
        String(p.qty),
        size(p.w),
        size(p.l),
        inches ? 'in' : 'cm',
        yes(p.centre),
        yes(p.match),
        yes(p.mayTurn),
        yes(p.typical),
      ]),
    ),
  ].join('');
}
