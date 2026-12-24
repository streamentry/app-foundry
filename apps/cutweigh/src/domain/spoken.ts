import { figures } from './figures.ts';
import { writeWeight } from './typed.ts';
import { KINDS, type Test, type Unit } from './types.ts';
import { KIND_MANY, SPOKEN } from '../words.ts';

/** A weight for a screen reader: the unit as a word. */
export const spokenWeight = (grams: number, unit: Unit): string =>
  `${writeWeight(grams, unit)} ${SPOKEN.units[unit]}`;

/** The block bar in words. */
export function spokenBar(test: Test): string {
  const { grams, left, over } = figures(test);
  const say = (n: number): string => spokenWeight(n, test.unit);
  return [
    `${say(test.grams)} in`,
    ...KINDS.filter((k) => grams[k] > 0).map((k) => `${say(grams[k])} ${KIND_MANY[k]}`),
    over ? `${say(-left)} more out than in` : `${say(left)} still on the block`,
  ]
    .map((part) => `${part}.`)
    .join(' ');
}
