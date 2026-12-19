/** Launch routing: decides once, when saved data first loads, whether to keep the saved game or open today's daily.
 *  Pure TypeScript with no dependencies. */
import type { Game, SolveRecord } from './domain';

export type LaunchPlan = 'resume' | 'startDaily';

/** Decides, once when saved data first loads, whether to keep the saved game or open today's daily. */
export function launchPlan(game: Game | null, todaySeed: string, records: readonly SolveRecord[]): LaunchPlan {
  if (game === null) return 'startDaily';
  if (game.completedAt === null) return 'resume';
  if (game.seed === todaySeed) return 'resume';
  if (records.some((r) => r.seed === todaySeed)) return 'resume';
  return 'startDaily';
}
