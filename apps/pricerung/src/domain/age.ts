const midnight = (ms: number): number => new Date(ms).setHours(0, 0, 0, 0);

/** Whole local calendar days since a price was confirmed; never negative. Rounding absorbs 23- and 25-hour days. */
export const ageDays = (at: number, now: number): number => Math.max(0, Math.round((midnight(now) - midnight(at)) / 86_400_000));

export function ageText(at: number, now: number): string {
  const d = ageDays(at, now);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 60) return `${d} days old`;
  return `${Math.round(d / 30)} months old`;
}

/** The owner's own calendar date, YYYY-MM-DD. */
export function dayKey(at: number): string {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
