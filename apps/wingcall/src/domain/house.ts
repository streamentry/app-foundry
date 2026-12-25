import { personKey, tidy } from './programme.ts';
import { LIMITS, isAct, type House, type Pair, type Recital, type Rules } from './types.ts';

export const GELS = 8;

/** Starting guesses, not measurements. Every hall is different, so every one can be changed. */
export const DEFAULT_HOUSE: House = {
  setups: [
    { id: 'piano', name: 'Piano', gel: 0 },
    { id: 'violin', name: 'Violin + piano', gel: 1 },
    { id: 'cello', name: 'Cello + piano', gel: 2 },
    { id: 'voice', name: 'Voice + piano', gel: 3 },
    { id: 'guitar', name: 'Guitar', gel: 4 },
    { id: 'ensemble', name: 'Ensemble', gel: 5 },
  ],
  pairs: [
    { a: 'piano', b: 'violin', seconds: 45 },
    { a: 'piano', b: 'cello', seconds: 75 },
    { a: 'piano', b: 'voice', seconds: 30 },
    { a: 'piano', b: 'guitar', seconds: 75 },
    { a: 'piano', b: 'ensemble', seconds: 180 },
    { a: 'violin', b: 'cello', seconds: 60 },
    { a: 'violin', b: 'voice', seconds: 30 },
    { a: 'cello', b: 'voice', seconds: 60 },
    { a: 'violin', b: 'ensemble', seconds: 180 },
    { a: 'cello', b: 'ensemble', seconds: 180 },
    { a: 'voice', b: 'ensemble', seconds: 180 },
    { a: 'guitar', b: 'ensemble', seconds: 180 },
  ],
  rules: { walkOn: 25, change: 90, guess: 180, rest: 5, intervalAfter: 60, callAhead: 10 },
};

/** Lowest and highest value of every rule. */
export const RULE_RANGE: Readonly<Record<keyof Rules, readonly [number, number]>> = {
  walkOn: [0, 300],
  change: [0, LIMITS.changeSeconds],
  guess: [10, LIMITS.actSeconds],
  rest: [0, 60],
  intervalAfter: [15, 240],
  callAhead: [1, 60],
};

const isPair = (p: Pair, a: string, b: string): boolean =>
  (p.a === a && p.b === b) || (p.a === b && p.b === a);

/** Null as seconds takes the pair's own time away, so that the usual one counts again. */
export function setPair(house: House, a: string, b: string, seconds: number | null): House {
  if (a === b) return house;
  const others = house.pairs.filter((p) => !isPair(p, a, b));
  return { ...house, pairs: seconds === null ? others : [...others, { a, b, seconds }] };
}

const freeName = (house: House, name: string, id: string): string | null => {
  const text = tidy(name).slice(0, LIMITS.name);
  const taken = house.setups.some((s) => s.id !== id && personKey(s.name) === personKey(text));
  return text === '' || taken ? null : text;
};

/** The first gel that no setup has yet. */
function nextGel(house: House): number {
  const used = new Set(house.setups.map((s) => s.gel));
  for (let gel = 0; gel < GELS; gel += 1) if (!used.has(gel)) return gel;
  return house.setups.length % GELS;
}

export function addSetup(house: House, id: string, name: string): House | null {
  const text = freeName(house, name, id);
  if (text === null || house.setups.length >= LIMITS.setups) return null;
  return { ...house, setups: [...house.setups, { id, name: text, gel: nextGel(house) }] };
}

export function renameSetup(house: House, id: string, name: string): House | null {
  const text = freeName(house, name, id);
  if (text === null) return null;
  return { ...house, setups: house.setups.map((s) => (s.id === id ? { ...s, name: text } : s)) };
}

export const setupUses = (recitals: readonly Recital[], id: string): number =>
  recitals.reduce((n, r) => n + r.items.filter((i) => isAct(i) && i.setupId === id).length, 0);

/** Null while an act needs it, or when it is the last one. */
export function removeSetup(house: House, recitals: readonly Recital[], id: string): House | null {
  if (house.setups.length < 2 || setupUses(recitals, id) > 0) return null;
  return {
    ...house,
    setups: house.setups.filter((s) => s.id !== id),
    pairs: house.pairs.filter((p) => p.a !== id && p.b !== id),
  };
}

/** Adds a setup for every id that the table does not know. */
export function mendIds(house: House, ids: Iterable<string>): House {
  const known = new Set(house.setups.map((s) => s.id));
  return [...ids]
    .filter((id) => !known.has(id))
    .slice(0, LIMITS.setups - house.setups.length)
    .reduce(
      (h, id, i) => ({
        ...h,
        setups: [...h.setups, { id, name: `Setup ${i + 1}`, gel: nextGel(h) }],
      }),
      house,
    );
}

/** Gives every setup that an act mentions a place in the table, so that a lost table does not cost a recital. */
export const mendHouse = (house: House, recitals: readonly Recital[]): House =>
  mendIds(
    house,
    new Set(recitals.flatMap((r) => r.items.flatMap((i) => (isAct(i) ? [i.setupId] : [])))),
  );
