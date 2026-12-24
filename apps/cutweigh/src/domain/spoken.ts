import { figures } from './figures.ts';
import { writeWeight } from './typed.ts';
import { KINDS, type Test, type Unit } from './types.ts';
import { KIND_MANY, SPOKEN } from '../words.ts';

/** A weight for a screen reader: the unit as a word. */
export const spokenWeight = (weight: number, unit: Unit): string =>
  `${writeWeight(weight, unit)} ${SPOKEN.units[unit]}`;

/** The block bar in words. */
export function spokenBar(test: Test): string {
  const { byKind, left, over } = figures(test);
  const say = (n: number): string => spokenWeight(n, test.unit);
  return [
    `${say(test.weight)} in`,
    ...KINDS.filter((k) => byKind[k] > 0).map((k) => `${say(byKind[k])} ${KIND_MANY[k]}`),
    over ? `${say(-left)} more out than in` : `${say(left)} still on the block`,
  ]
    .map((part) => `${part}.`)
    .join(' ');
}
