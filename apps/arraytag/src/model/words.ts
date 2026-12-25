import { faceOf, moduleAt, readKey, spotAt, whereIn, type OnString } from './board.ts';
import { checkJob, type Check } from './checks.ts';
import type { Refusal } from './job.ts';
import type { Doubt, Unreadable } from './label.ts';
import type { Odd } from './pattern.ts';
import type { GearKind, Job, Pattern, Place, SwapReason } from './types.ts';

export const count = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
export const inRow = ({ row, col }: Place): string => `row ${row + 1}, column ${col + 1}`;
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export const tail = (serial: string): string => serial.slice(-4);
/** String and position in one: "A12". A point stands between two digits, or A1 at 2 would read like A at 12. */
export const wiredAs = ({ strand: { label }, pos }: OnString): string =>
  /\d$/.test(label) ? `${label}.${pos}` : `${label}${pos}`;
export const group = (serial: string): string => serial.match(/.{1,4}/g)?.join(' ') ?? '';

/** "South, row 1, column 2" */
export function placeName(job: Job, key: string): string {
  const read = readKey(key);
  const face = read === null ? undefined : faceOf(job, read.faceId);
  return read === null || face === undefined ? '' : `${face.name}, ${inRow(read.place)}`;
}

/** What a screen reader says for one place on the board. Drawing a whole board, the string is known already. */
export function paneSpeech(job: Job, key: string, on: OnString | null = whereIn(job, key)): string {
  const read = readKey(key);
  const face = read === null ? undefined : faceOf(job, read.faceId);
  const spot = read === null || face === undefined ? undefined : spotAt(face, read.place);
  if (read === null || spot === undefined) return '';
  return [
    cap(inRow(read.place)),
    ...(on === null ? [] : [`string ${on.strand.label} position ${on.pos}`]),
    spot.off ? 'no module' : spot.serial === '' ? 'empty' : `serial ending ${tail(spot.serial)}`,
  ].join(', ');
}

export function oddLine(odd: Odd): string {
  if (odd.kind === 'length') return `The others here have ${odd.want} signs.`;
  if (odd.kind === 'start') return `The others here start with ${odd.want}.`;
  return `Sign ${odd.at} is a ${odd.want} on the others.`;
}
export const doubtLine = (job: Job, why: Doubt): string =>
  why.kind === 'twin'
    ? `Already at ${placeName(job, why.key)}.`
    : why.kind === 'elsewhere'
      ? `Already on the job ${why.job}.`
      : why.kind === 'stem'
        ? 'This is only the beginning that the others share.'
        : oddLine(why.odd);

/** Title and detail of one line in the checks. */
export function checkLine(job: Job, check: Check): readonly [string, string] {
  if (check.kind === 'count') {
    const label = job.strands.find((s) => s.id === check.strandId)?.label ?? '';
    return [`String ${label}`, `${count(check.have, 'module')}, planned ${check.want}.`];
  }
  const where = `${placeName(job, check.key)}.`;
  if (check.kind === 'empty') return ['No serial', where];
  if (check.kind === 'odd') return ['Unlike its neighbors', `${where} ${oddLine(check.odd)}`];
  const face = readKey(check.key)?.faceId;
  const others = check.others.map((k) => {
    const m = moduleAt(job, k);
    return m !== null && m.face.id === face ? inRow(m.place) : placeName(job, k);
  });
  return ['Repeated serial', `${where} Also at ${others.join('; ')}.`];
}

/** Everything that is open on a job in one phrase. Empty when nothing is. */
export function open(job: Job): string {
  const checks = checkJob(job);
  const empty = checks.filter((c) => c.kind === 'empty').length;
  const rest = checks.length - empty;
  return [
    ...(empty > 0 ? [count(empty, 'place without a serial', 'places without a serial')] : []),
    ...(rest > 0 ? [count(rest, 'point to check', 'points to check')] : []),
  ].join(' and ');
}

export const REFUSED: Readonly<Record<Refusal, string>> = {
  gone: 'That place is no longer on this roof.',
  'no-module': 'No module belongs here. Use Shape to add one.',
  'holds-serial': 'Something is written on a place that would go. Clear its serial and note first.',
  'has-history': 'This module was swapped. Take the swap back first.',
  'no-serial': 'There is no serial here yet.',
  'same-serial': 'That is the serial it has now.',
  'no-name': 'Give it a name first.',
  'same-name': 'That name is already used on this job.',
  size: 'A face has 1 to 20 rows and 1 to 30 columns.',
  full: 'This job cannot hold any more of these.',
  'run-over': 'No empty place is left on this walk.',
  'moved-on': 'That place has changed since.',
  'no-start': 'Tap the first module of the string.',
  'nothing-left': 'There is nothing left to do here.',
};
export const UNREADABLE: Readonly<Record<Unreadable, string>> = {
  blank: 'Nothing was entered.',
  short: 'Too short for a serial.',
  long: 'Too long for a serial. It may be a data label.',
  marks: 'This label holds more than a serial.',
  link: 'This is a web link, not a serial.',
  product: 'This is a product code, the same on every box.',
};
export const REASON: Readonly<Record<SwapReason, string>> = {
  fault: 'Fault',
  damage: 'Damage',
  claim: 'Warranty claim',
  upgrade: 'Upgrade',
  other: 'Other',
};
export const GEAR: Readonly<Record<GearKind, string>> = {
  inverter: 'Inverter',
  optimizer: 'Optimizer',
  battery: 'Battery',
  other: 'Other',
};
export const PATTERN: Readonly<Record<Pattern, string>> = {
  rows: 'Rows',
  snake: 'Back and forth',
  columns: 'Columns',
};
