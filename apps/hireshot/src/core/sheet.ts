import { sumText } from './coin.ts';
import { stageOf, type Hire, type Stage } from './hire.ts';
import { progress } from './pairs.ts';
import { plainStamp } from './time.ts';

const FORMULA = /^\s*[=+\-@＝＋－＠]|^[\t\r]/u;
/** One cell. Text that a spreadsheet could run as a formula gets an apostrophe in front. */
export function cell(value: string): string {
  const safe = FORMULA.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const STAGE_WORDS: Readonly<Record<Stage, string>> = {
  collecting: 'Not finished',
  away: 'Out',
  deposit: 'Deposit open',
  closed: 'Closed',
};
const HEADS = [
  'Thing', 'From', 'Agreement', 'State', 'Out', 'Due back', 'Returned', 'Views', 'Matched', 'Skipped',
  'Changed', 'Damaged before', 'Deposit', 'Refunded', 'Kept', 'Currency', 'Note',
] as const; // prettier-ignore

function row(hire: Hire): readonly string[] {
  const { deposit, settled } = hire;
  const { total, matched, skipped, changed } = progress(hire);
  const when = (ms: number | null): string => (ms === null ? '' : plainStamp(ms));
  const sum = (minor: number): string => (deposit === null ? '' : sumText({ ...deposit, minor }));
  const refunded = settled?.kind === 'refunded' ? settled.minor : 0;
  return [
    hire.thing,
    hire.firm,
    hire.agreement,
    STAGE_WORDS[stageOf(hire)],
    when(hire.outAt),
    when(hire.dueAt),
    when(hire.backAt),
    `${total}`,
    `${matched}`,
    `${skipped}`,
    `${changed}`,
    `${hire.views.filter((v) => v.damage !== null).length}`,
    deposit === null ? '' : sum(deposit.minor),
    settled === null ? '' : sum(refunded),
    settled === null || deposit === null ? '' : sum(deposit.minor - refunded),
    deposit?.mark ?? '',
    hire.note,
  ];
}
export const hireTable = (hires: readonly Hire[]): string =>
  [HEADS, ...hires.map(row)].map((cells) => `${cells.map(cell).join(',')}\r\n`).join('');
