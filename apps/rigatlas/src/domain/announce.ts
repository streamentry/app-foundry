/**
 * Which messages a screen reader should hear. Pure functions only; the screens call `announce()`
 * from ui/haptics.ts with the result.
 */

export interface AnnounceHint {
  readonly tone: 'ok' | 'warn';
  readonly text: string;
}

/**
 * A warning is announced only when it appears or changes, never again while the same warning stays
 * on screen. Returns the text to announce, or null.
 */
export function warningToAnnounce(previous: string | null, next: AnnounceHint | null): string | null {
  if (next === null || next.tone !== 'warn') return null;
  return next.text !== previous ? next.text : null;
}

export function savedMessage(kind: 'service' | 'reading'): string {
  return kind === 'service' ? 'Service saved' : 'Reading saved';
}
