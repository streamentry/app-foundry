import { generatePuzzle, newGame, placeDigit, toggleNote, addElapsed, type Game, type SolveRecord } from './domain';

/** Store-screenshot states. Only reachable in builds made with EXPO_PUBLIC_DEMO_SEED=1. */
export const DEMO_ENABLED = process.env.EXPO_PUBLIC_DEMO_SEED === '1';
export type DemoShot = 'mid' | 'notes' | 'solved' | 'hard';

export function demoGame(shot: DemoShot): Game {
  const difficulty = shot === 'hard' ? 'hard' : 'medium';
  let g = newGame(generatePuzzle('daily-2026-12-14', difficulty));
  const empty = g.givens.flatMap((v, i) => (v === 0 ? [i] : []));
  const fill = shot === 'solved' ? empty.length : shot === 'hard' ? 9 : Math.floor(empty.length * 0.45);
  for (const i of empty.slice(0, fill)) g = placeDigit(g, i, g.solution[i]!, '2026-12-14T08:12:00.000Z');
  if (shot === 'notes' || shot === 'hard') {
    for (const i of empty.slice(fill, fill + 12)) {
      const right = g.solution[i]!;
      g = toggleNote(g, i, right);
      g = toggleNote(g, i, right === 9 ? 1 : right + 1);
    }
  }
  return addElapsed(g, shot === 'solved' ? 512_000 : shot === 'hard' ? 734_000 : 268_000);
}

export const DEMO_RECORDS: SolveRecord[] = [
  { seed: 'd1', difficulty: 'medium', elapsedMs: 488_000, mistakes: 0, completedAt: '2026-12-13T08:00:00.000Z' },
  { seed: 'd2', difficulty: 'easy', elapsedMs: 251_000, mistakes: 1, completedAt: '2026-12-12T08:00:00.000Z' },
  { seed: 'd3', difficulty: 'hard', elapsedMs: 905_000, mistakes: 2, completedAt: '2026-12-11T08:00:00.000Z' },
  { seed: 'd4', difficulty: 'medium', elapsedMs: 530_000, mistakes: 1, completedAt: '2026-12-10T08:00:00.000Z' },
  { seed: 'd5', difficulty: 'expert', elapsedMs: 1_420_000, mistakes: 3, completedAt: '2026-12-09T08:00:00.000Z' },
];
