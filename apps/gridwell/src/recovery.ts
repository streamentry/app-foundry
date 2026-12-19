/** What to do with the saved-game text at load. */
export type RecoveryPlan = { backup: false } | { backup: true; raw: string };

/** Suffix appended to the game storage key for the one-time backup of an unreadable saved game. */
export const UNREADABLE_SUFFIX = '.unreadable';

/**
 * raw: text under the game key (null if none). readable: whether it parsed into a valid game.
 * existingBackup: text already under the backup key (null if none).
 * Back up only when raw is a non-empty string that is not readable and no backup exists yet
 * (an existing backup is never replaced).
 */
export function recoveryPlan(raw: string | null, readable: boolean, existingBackup: string | null): RecoveryPlan {
  if (raw === null || raw === '' || readable || existingBackup !== null) return { backup: false };
  return { backup: true, raw };
}
