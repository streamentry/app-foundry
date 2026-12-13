import { Platform, Settings } from 'react-native';
import { addDays, dayKey } from './dates.ts';
import { makeCard, type Card, type Deck } from './domain';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';

export function demoOn(): boolean {
  return DEMO_ENABLED && Platform.OS === 'ios' && Settings.get('FlipdeckDemo') === 'on';
}

/** `-FlipdeckDemoRoute deck|study|card|settings` opens that screen for its screenshot. */
export function demoRoute(): string | null {
  if (!demoOn()) return null;
  const r: unknown = Settings.get('FlipdeckDemoRoute');
  switch (r) {
    case 'deck': return '/deck?id=demo-es';
    case 'study': return '/study?deck=demo-es&demo=1';
    case 'card': return '/card?deck=demo-es';
    case 'settings': return '/settings';
    default: return null;
  }
}

const ES: readonly [string, string][] = [
  ['la biblioteca', 'the library'], ['el aeropuerto', 'the airport'], ['la estación', 'the station'], ['el mercado', 'the market'],
  ['la farmacia', 'the pharmacy'], ['el ayuntamiento', 'the town hall'], ['la panadería', 'the bakery'], ['el semáforo', 'the traffic light'],
  ['la esquina', 'the corner'], ['el puente', 'the bridge'], ['la plaza', 'the square'], ['el museo', 'the museum'],
];
const CAPS: readonly [string, string][] = [['Australia', 'Canberra'], ['Canada', 'Ottawa'], ['Brazil', 'Brasília'], ['Turkey', 'Ankara'], ['Switzerland', 'Bern'], ['Vietnam', 'Hanoi']];
const BIO: readonly [string, string][] = [['Mitochondria', 'Makes most of the cell’s ATP'], ['Ribosome', 'Builds proteins from RNA'], ['Osmosis', 'Water moving across a membrane'], ['Enzyme', 'A protein that speeds up a reaction'], ['Photosynthesis', 'Light, water and CO₂ become sugar and O₂']];

function deck(id: string, name: string, rows: readonly [string, string][], today: string, dueEvery: number, seenFrom: number): Deck {
  const cards: Card[] = rows.map(([f, b], i) => {
    const c = makeCard(`${id}-${i}`, f, b, today);
    if (i < seenFrom) return c;
    // Seen cards: spread due dates from 3 days ago to 9 days ahead; some are due today or overdue.
    const offset = (i % dueEvery) * 2 - 3;
    return { ...c, seen: true, reps: 2, interval: 3, due: addDays(today, offset) };
  });
  return { id, name, cards };
}

export function demoDecks(now = new Date()): { decks: Deck[]; days: string[] } {
  const today = dayKey(now);
  return {
    decks: [deck('demo-es', 'Spanish: around town', ES, today, 5, 4), deck('demo-caps', 'Capital cities', CAPS, today, 4, 2), deck('demo-bio', 'Biology terms', BIO, today, 6, 5)],
    days: [-4, -3, -2, -1].map((n) => addDays(today, n)),
  };
}
