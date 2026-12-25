import type { Act, Day, Item, Recital } from './types.ts';

/** A made-up recital to look around in. Everybody in it is called Sample. */
const PEOPLE = {
  ada: 'Ada Sample',
  ben: 'Ben Sample',
  cleo: 'Cleo Sample',
  dov: 'Dov Sample',
  esme: 'Esme Sample',
  finn: 'Finn Sample',
  gita: 'Gita Sample',
  hugo: 'Hugo Sample',
  iris: 'Iris Sample',
  jonas: 'Jonas Sample',
} as const;
type Name = keyof typeof PEOPLE;

let n = 0;
const act = (
  who: readonly Name[],
  piece: string,
  composer: string,
  seconds: number | null,
  setupId: string,
  more: Partial<Act> = {},
): Act => {
  n += 1;
  return {
    kind: 'act',
    id: `sample-${n}`,
    performers: who.map((w) => PEOPLE[w]),
    accompanist:
      setupId === 'piano' || setupId === 'guitar' || setupId === 'ensemble' ? '' : 'Teacher Sample',
    piece,
    composer,
    seconds,
    setupId,
    needs: [],
    level: null,
    change: null,
    pinned: false,
    ...more,
  };
};

export function sampleRecital(date: Day): Recital {
  n = 0;
  const items: readonly Item[] = [
    { kind: 'welcome', id: 'sample-welcome', title: 'Welcome', seconds: 180 },
    act(['ada'], 'Minuet in G', 'Petzold', 105, 'piano', { needs: ['footstool'], pinned: true }),
    act(['ben'], 'Gavotte', 'Gossec', 150, 'violin', { needs: ['stand'] }),
    act(['cleo'], 'Arabesque', 'Burgmüller', 80, 'piano'),
    act(['dov'], 'The Swan', 'Saint-Saëns', 190, 'cello', { needs: ['chairs'] }),
    act(['esme'], 'Für Elise', 'Beethoven', 200, 'piano'),
    act(['finn'], 'Romance', 'Traditional', 165, 'guitar', { needs: ['footstool', 'chairs'] }),
    act(['gita'], 'Greensleeves', 'Traditional', 140, 'violin', { needs: ['stand'] }),
    act(['hugo'], 'Prelude in C', 'Bach', 135, 'piano'),
    { kind: 'interval', id: 'sample-interval', title: 'Interval', seconds: 900 },
    act(['iris'], 'Caro mio ben', 'Giordani', 170, 'voice'),
    act(['jonas'], 'Bourrée', 'Bach', 125, 'cello', { needs: ['chairs'] }),
    act(['ada', 'cleo'], 'Duet in C', 'Diabelli', 210, 'piano'),
    act(['ben', 'gita', 'dov'], 'Canon', 'Pachelbel', null, 'ensemble', {
      needs: ['stand', 'chairs'],
    }),
    act(['hugo'], 'Clair de lune', 'Debussy', 310, 'piano', { needs: ['turner'], pinned: true }),
    { kind: 'awards', id: 'sample-awards', title: 'Certificates', seconds: 300 },
  ];
  return {
    id: 'sample-recital',
    name: 'Sample recital',
    date,
    start: 15 * 60,
    target: 16 * 60 + 5,
    venue: 'Sample Hall',
    items,
    run: null,
    sample: true,
  };
}

/** Whether there is a recital the teacher made. */
export const hasOwn = (recitals: readonly Recital[]): boolean => recitals.some((r) => !r.sample);
