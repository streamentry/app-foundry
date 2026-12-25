import type { RefusalCode } from './change.ts';
import type { ReadError } from './tape.ts';
import type { About, Head, HeadKind, Part, PartKind, TroubleKind, Yard } from './types.ts';

/** English words for what the yard holds. Everything a flag means can be said without seeing it. */
export const HEAD_WORDS: Readonly<Record<HeadKind, string>> = {
  spray: 'spray',
  rotor: 'rotor',
  drip: 'drip',
  bubbler: 'bubbler',
};
export const PART_WORDS: Readonly<Record<PartKind, string>> = {
  valvebox: 'valve box',
  shutoff: 'main shut-off',
  backflow: 'backflow preventer',
  splice: 'wire splice',
};
/** Each word goes after "is". */
export const TROUBLE_WORDS: Readonly<Record<TroubleKind, string>> = {
  leaking: 'leaking',
  blocked: 'blocked',
  tilted: 'tilted',
  notup: 'not popping up',
  broken: 'broken',
  stuck: 'stuck',
};

export const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
export const many = (n: number, one: string, more = `${one}s`): string =>
  `${n} ${n === 1 ? one : more}`;

export const stationOf = (y: Yard, id: string) => y.stations.find((s) => s.id === id);
export const viewName = (y: Yard, id: string): string =>
  y.views.find((v) => v.id === id)?.name ?? '';
export const stationTitle = (y: Yard, id: string): string => {
  const s = stationOf(y, id);
  if (s === undefined) return 'Station';
  return s.name === '' ? `Station ${s.no}` : `Station ${s.no}, ${s.name}`;
};
export const partTitle = (part: Part): string =>
  part.name === '' ? capital(PART_WORDS[part.part]) : part.name;

const sentence = (words: readonly (string | null)[]): string =>
  words.filter((w) => w !== null && w !== '').join(', ');

export const flagLine = (y: Yard, h: Head): string =>
  sentence([
    `Station ${stationOf(y, h.station)?.no ?? '?'}`,
    h.head === null ? 'head' : HEAD_WORDS[h.head],
    viewName(y, h.at.view),
    h.trouble && TROUBLE_WORDS[h.trouble.what],
  ]);
export const partLine = (y: Yard, p: Part): string =>
  sentence([
    partTitle(p),
    p.name === '' ? null : PART_WORDS[p.part],
    p.at === null ? 'not on a picture' : viewName(y, p.at.view),
    p.trouble && TROUBLE_WORDS[p.trouble.what],
  ]);
/** What a repair was about, also when only the station is left. */
export function aboutLine(y: Yard, { kind, id }: About): string {
  if (kind === 'station') return stationTitle(y, id);
  const h = y.heads.find((one) => one.id === id);
  if (h !== undefined) return flagLine(y, { ...h, trouble: null });
  const p = y.parts.find((one) => one.id === id);
  return p === undefined ? '' : partLine(y, { ...p, trouble: null });
}

export const REFUSED: Readonly<Record<RefusalCode, string>> = {
  number_taken: 'Another station already has this number.',
  bad_number: 'Station numbers go from 1 to 99.',
  gone: 'It is no longer here. Go back and open it again.',
  double_id: 'It was already saved.',
  bad_spot: 'That spot is beside the picture.',
  bad_trouble: 'This problem does not fit here.',
  nothing_said: 'A name or a few words are missing.',
  bad_day: 'That day is not in the calendar.',
  bad_cost: 'The cost is not a sum the app can keep.',
  bad_length: 'That length cannot be kept.',
  full: 'There is no room for more of these.',
};
export const UNREAD: Readonly<Record<ReadError, string>> = {
  empty: 'No length yet.',
  zero: 'Zero is no distance.',
  not_a_number: 'Digits only, like 14 and 3 1/2.',
  inches_over: '12 inches or more: add a foot.',
  not_sixteenths: 'Inches go in sixteenths.',
  too_long: 'Longer than 300 m or 984 ft.',
};
