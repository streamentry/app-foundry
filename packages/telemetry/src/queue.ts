import { utf8Encode } from './encoding.ts';
import type { QueuedEvent } from './types.ts';

const DAY = 24 * 60 * 60 * 1000;
export const MAX_EVENTS = 500;
export const MAX_QUEUE_BYTES = 256 * 1024;
export const MAX_AGE_MS = 7 * DAY;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const NAME = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;

/** Returns a new bounded queue (7 days, 500 events, 256 KiB) and how many events were dropped. */
export function boundQueue(
  events: readonly QueuedEvent[],
  now: number,
): { events: QueuedEvent[]; dropped: number } {
  const cutoff = now - MAX_AGE_MS;
  let kept = events.filter((e) => e.occurred_at >= cutoff).slice(-MAX_EVENTS);
  // Drop oldest first until the stored JSON fits. Halve the excess to avoid quadratic work.
  let size = utf8Encode(JSON.stringify(kept)).length;
  while (kept.length > 0 && size > MAX_QUEUE_BYTES) {
    const excess = Math.max(1, Math.floor(kept.length * (1 - MAX_QUEUE_BYTES / size)));
    kept = kept.slice(excess);
    size = utf8Encode(JSON.stringify(kept)).length;
  }
  return { events: kept, dropped: events.length - kept.length };
}

function isStoredEvent(value: unknown): value is QueuedEvent {
  if (typeof value !== 'object' || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    UUID.test(e.id) &&
    typeof e.install_id === 'string' &&
    UUID.test(e.install_id) &&
    typeof e.name === 'string' &&
    NAME.test(e.name) &&
    typeof e.occurred_at === 'number' &&
    Number.isSafeInteger(e.occurred_at) &&
    (e.session_id === undefined || (typeof e.session_id === 'string' && UUID.test(e.session_id))) &&
    (e.props === undefined ||
      (typeof e.props === 'object' && e.props !== null && !Array.isArray(e.props)))
  );
}

/** Reads stored JSON defensively. Anything malformed is discarded, never sent. */
export function parseQueue(raw: string | null): QueuedEvent[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isStoredEvent).map((e) => ({ ...e, props: e.props ?? {} }));
  } catch {
    return [];
  }
}
