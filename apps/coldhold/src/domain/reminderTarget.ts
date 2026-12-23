const text = (value: unknown): string => (typeof value === 'string' ? value : '');

export type ReminderTarget = '/log' | { readonly pathname: '/record' | '/history'; readonly params: Readonly<Record<string, string>> };

/**
 * Where a tapped reminder leads: the unit to recheck, the round that is due, or the screen its words are about.
 * Null means the board. Reminders set by 1.0 carry no unit, so they open the board too.
 */
export function reminderTarget(data: Readonly<Record<string, unknown>>): ReminderTarget | null {
  const unitId = text(data.unitId);
  const round = text(data.round);
  if (data.kind === 'check') return round ? { pathname: '/record', params: { round } } : null;
  if (data.trigger === 'week') return '/log';
  if (!unitId) return null;
  if (data.trigger === 'drift') return { pathname: '/history', params: { unitId } };
  return data.kind === 'recheck' || data.trigger === 'recheck' ? { pathname: '/record', params: { unitId } } : null;
}
