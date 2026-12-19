import { MAX_PLANTS, parsePlants, type Plant } from './domain.ts';

export const BACKUP_APP = 'leafcue';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024;

export interface Backup { app: 'leafcue'; version: 1; exportedAt: string; plants: Plant[] }

const NOT_A_BACKUP = 'That file is not a Leafcue backup.';

export function makeBackup(plants: readonly Plant[], now: Date): Backup {
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), plants: [...plants] };
}

/** Validates a whole backup file. Throws a RangeError whose message is shown to the user; nothing is returned unless every plant is valid. */
export function parseBackup(text: string): Plant[] {
  if (text.length > MAX_BACKUP_BYTES) throw new RangeError('That file is too large to be a Leafcue backup.');
  let data: unknown;
  try { data = JSON.parse(text); } catch { throw new RangeError(NOT_A_BACKUP); }
  if (typeof data !== 'object' || data === null) throw new RangeError(NOT_A_BACKUP);
  const x = data as Record<string, unknown>;
  if (x.app !== BACKUP_APP || !Array.isArray(x.plants)) throw new RangeError(NOT_A_BACKUP);
  if (x.version !== BACKUP_VERSION) throw new RangeError('This backup was made by a newer Leafcue. Update the app first.');
  const raw = x.plants as unknown[];
  if (raw.length > MAX_PLANTS) throw new RangeError(`A backup can hold up to ${MAX_PLANTS} plants.`);
  const plants = parsePlants(raw);
  if (plants.length !== raw.length) throw new RangeError('Some plants in this backup are damaged, so nothing was restored.');
  return plants;
}
