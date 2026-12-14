import { Platform, Settings } from 'react-native';
import { addDays, dayKey } from './dates.ts';
import { makePlant, type Plant, type Spot } from './domain';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';
export type DemoShot = 'today' | 'calm';

/** The screenshot state from the iOS launch argument `-LeafcueDemo <today|calm>` (no URL prompt). */
export function demoShot(): DemoShot | null {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return null;
  const arg: unknown = Settings.get('LeafcueDemo');
  return arg === 'today' || arg === 'calm' ? arg : null;
}

/** `-LeafcueDemoRoute plant|settings` opens that screen for its screenshot. */
export function demoRoute(): string | null {
  if (!DEMO_ENABLED || Platform.OS !== 'ios') return null;
  const r: unknown = Settings.get('LeafcueDemoRoute');
  return r === 'settings' ? '/settings' : r === 'plant' ? '/plant?id=demo-monstera' : null;
}

const ROWS: readonly [string, string, Spot, number, number][] = [
  ['demo-monstera', 'Monstera', 'living', 7, 9],
  ['demo-basil', 'Basil', 'kitchen', 3, 4],
  ['demo-fig', 'Fiddle-leaf fig', 'living', 10, 10],
  ['demo-lily', 'Peace lily', 'bath', 5, 5],
  ['demo-snake', 'Snake plant', 'bedroom', 14, 12],
  ['demo-pothos', 'Pothos', 'kitchen', 7, 3],
  ['demo-rosemary', 'Rosemary', 'outdoor', 5, 1],
  ['demo-aloe', 'Aloe vera', 'office', 21, 8],
];

/** Eight plants relative to the real date, so the list always shows late, due and upcoming plants. */
export function demoPlants(shot: DemoShot, now = new Date()): Plant[] {
  const today = dayKey(now);
  return ROWS.map(([id, name, spot, intervalDays, agoDays]) => {
    const last = shot === 'calm' ? addDays(today, -Math.min(agoDays, intervalDays - 3)) : addDays(today, -agoDays);
    // Five earlier waterings with a slightly uneven rhythm, so the plant sheet shows its recent waterings.
    const gaps = [intervalDays, intervalDays + 1, intervalDays - 1, intervalDays].map((g) => Math.max(1, g));
    const history = gaps.reduce<string[]>((days, g) => [addDays(days[0]!, -g), ...days], [last]);
    return { ...makePlant(id, { name, spot, intervalDays, lastWatered: last }, today), history };
  });
}
