/**
 * Fills an empty database with sample units, readings and ticks for store screenshots, using the repository
 * functions it is given. The app calls this only when `process.env.EXPO_PUBLIC_DEMO_SEED === '1'` (see AppState);
 * production never does. It never schedules a notification.
 */
import type { ChecklistItem, ChecklistTick } from '../domain/checklist.ts';
import type { TFn } from '../domain/messages.ts';
import type { Reading } from '../domain/readings.ts';
import type { TempScale } from '../domain/temperature.ts';
import type { HoldUnit } from '../domain/units.ts';
import { REMINDERS_OFF } from '../domain/reminderSettings.ts';
import { buildDemoRecords } from './records.ts';

/** The slice of the repository the seed needs. */
export interface SeedRepository {
  listUnits: () => Promise<HoldUnit[]>;
  saveUnits: (units: readonly HoldUnit[]) => Promise<void>;
  saveReading: (reading: Reading) => Promise<void>;
  saveItems: (items: readonly ChecklistItem[]) => Promise<void>;
  saveTick: (tick: ChecklistTick) => Promise<void>;
  setPreference: (key: string, value: string) => Promise<void>;
}

/** Returns true if it inserted records. Does nothing when any unit already exists. */
export async function seedDemoIfEmpty(repo: SeedRepository, t: TFn, now: Date = new Date(), scale: TempScale = 'C'): Promise<boolean> {
  if ((await repo.listUnits()).length > 0) return false;
  const { units, readings, items, ticks, initials } = buildDemoRecords(t, now, scale);
  await repo.saveUnits(units);
  // Oldest first, so a recheck is saved after the reading it points at.
  for (const reading of [...readings].sort((a, b) => a.takenAt - b.takenAt)) await repo.saveReading(reading);
  await repo.saveItems(items);
  for (const tick of ticks) await repo.saveTick(tick);
  await repo.setPreference('initials', initials);
  await repo.setPreference('kitchen', t('demo.kitchen'));
  await repo.setPreference('reminders', JSON.stringify(REMINDERS_OFF));
  return true;
}
