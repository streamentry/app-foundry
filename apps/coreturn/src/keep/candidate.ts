import type { Backup } from '../logic/backup.ts';

/** The backup that was read and is being compared with the board. In memory only; nothing has been replaced yet. */
let candidate: Backup | null = null;
export const holdCandidate = (backup: Backup | null): void => {
  candidate = backup;
};
export const heldCandidate = (): Backup | null => candidate;
