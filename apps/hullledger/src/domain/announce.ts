/**
 * Spoken confirmations for screen readers. VoiceOver ignores live regions, so these messages are
 * announced explicitly after a save or when a meter hint first turns into a warning.
 */
import { meterHintIsWarning, meterHintText, type MeterHint } from './meter.ts';

export type SavedThing = 'service' | 'reading' | 'equipment' | 'item' | 'vessel';

const NEW_SAVED: Record<SavedThing, string> = {
  service: 'Service logged.',
  reading: 'Meter reading saved.',
  equipment: 'Equipment date saved.',
  item: 'Service item saved.',
  vessel: 'Vessel saved.',
};

/** What to say after a record is saved. `edited` is true when an existing record was changed. */
export function savedAnnouncement(thing: SavedThing, edited: boolean): string {
  return edited ? 'Changes saved.' : NEW_SAVED[thing];
}

/**
 * The hint text to speak, only when the value has just turned into a warning (or changed which
 * warning applies). Typing within the same warning stays silent.
 */
export function hintAnnouncement(previous: MeterHint | null, next: MeterHint | null): string | null {
  if (!next || !meterHintIsWarning(next)) return null;
  if (previous === null || !meterHintIsWarning(previous) || previous.kind !== next.kind) return meterHintText(next);
  return null;
}
