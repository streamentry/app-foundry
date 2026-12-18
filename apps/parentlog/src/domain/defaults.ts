/** Starting values for a new handover, taken from the most recent handover in the log. */
import { wallClock } from './dates.ts';
import type { Entry, HandoverEntry } from './types.ts';

export interface HandoverDefaults {
  readonly scheduledAt: Date;
  readonly place: string;
  readonly children: string[];
}

/** The newest non-withdrawn handover: greatest occurredAt, ties broken by the higher seq. ISO instants compare as text. */
function latestHandover(entries: readonly Entry[]): HandoverEntry | null {
  let best: HandoverEntry | null = null;
  for (const entry of entries) {
    if (entry.kind !== 'handover' || entry.withdrawn) continue;
    if (best === null || entry.occurredAt > best.occurredAt || (entry.occurredAt === best.occurredAt && entry.seq > best.seq)) {
      best = entry;
    }
  }
  return best;
}

/**
 * Defaults for a new handover. The scheduled time keeps the wall-clock time the last handover was scheduled for,
 * read at that entry's own UTC offset, and is placed on today's local calendar day.
 */
export function handoverDefaults(entries: readonly Entry[], now: Date, knownChildren: readonly string[]): HandoverDefaults | null {
  const last = latestHandover(entries);
  if (last === null) return null;
  const wc = wallClock(last.scheduledAt, last.utcOffsetMin);
  const scheduledAt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), wc.getUTCHours(), wc.getUTCMinutes());
  const known = new Set(knownChildren);
  return { scheduledAt, place: last.place, children: last.children.filter((child) => known.has(child)) };
}
