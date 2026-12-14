import type { Property } from './types.ts';

/** Same bounded-identifier shape the service accepts. Free text cannot match it. */
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const APP_ID = /^[a-z0-9][a-z0-9._-]{0,127}$/;
const LOCALE = /^[a-zA-Z0-9-]{1,24}$/;

/** Names the client emits itself. */
export const LIFECYCLE_EVENTS: ReadonlySet<string> = new Set([
  'first_open',
  'session_start',
  'active_day',
  'session_end',
  'telemetry_queue_loss',
]);

/**
 * Property keys that may ever leave the device. Money, currency and transaction keys are
 * deliberately absent: these apps hold private records and never report amounts.
 */
export const PROPERTY_KEYS: ReadonlySet<string> = new Set([
  'feature',
  'source',
  'result',
  'reason',
  'step',
  'error_code',
  'duration_seconds',
  'duration_ms',
  'dropped_count',
]);

const MAX_PROPS = 8;

export function isAllowedEventName(name: unknown, registered: ReadonlySet<string>): name is string {
  if (typeof name !== 'string' || !IDENTIFIER.test(name)) return false;
  return LIFECYCLE_EVENTS.has(name) || registered.has(name);
}

/**
 * Keeps allowlisted keys with booleans, finite numbers or identifier-shaped strings.
 * Callers must pass constants (feature names), never text the user typed.
 */
export function sanitizeProps(input: unknown): Record<string, Property> {
  const out: Record<string, Property> = {};
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return out;
  for (const [key, value] of Object.entries(input)) {
    if (Object.keys(out).length >= MAX_PROPS) break;
    if (!PROPERTY_KEYS.has(key)) continue;
    if (typeof value === 'boolean') out[key] = value;
    else if (typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 1e12)
      out[key] = value;
    else if (typeof value === 'string' && IDENTIFIER.test(value)) out[key] = value;
  }
  return out;
}

/** Lowercases and validates. Returns null when the id would be rejected by the service. */
export function normalizeAppId(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const id = value.toLowerCase();
  return APP_ID.test(id) ? id : null;
}

export function sanitizeMetadataValue(value: unknown): string | undefined {
  const text = typeof value === 'number' && Number.isFinite(value) ? String(value) : value;
  return typeof text === 'string' && IDENTIFIER.test(text) ? text : undefined;
}

export function sanitizeLocale(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const text = value.replace(/_/g, '-');
  return LOCALE.test(text) ? text : undefined;
}
