export type Settings = {
  /** Printed at the top of a statement. */
  readonly business: string;
  /** ISO 4217 code used to show reference values; empty until the owner picks one. */
  readonly currency: string;
  /** Crates out this many days or more count as waiting too long. */
  readonly overdueDays: number;
  readonly nudgeOverdue: boolean;
  readonly nudgeTally: boolean;
  /** Preferred hour for a reminder; null follows the hour the app is usually opened. */
  readonly nudgeHour: number | null;
};

export const DEFAULT_SETTINGS: Settings = Object.freeze({
  business: '',
  currency: '',
  overdueDays: 28,
  nudgeOverdue: true,
  nudgeTally: true,
  nudgeHour: null,
});

export const OVERDUE_CHOICES: readonly number[] = [7, 14, 21, 28, 42, 60];

/** One step on the waiting limit, along the usual choices. Null at either end. A limit from a backup may sit between two. */
export function limitStep(current: number, way: 1 | -1): number | null {
  const beyond = OVERDUE_CHOICES.filter((d) => (way === 1 ? d > current : d < current));
  return (way === 1 ? beyond[0] : beyond.at(-1)) ?? null;
}

/** When in the day a reminder may come. Null is the hour the app is usually opened. */
export const DAY_PARTS: readonly { readonly name: string; readonly hour: number | null }[] = [
  { name: 'Usual', hour: null },
  { name: 'Morning', hour: 8 },
  { name: 'Midday', hour: 12 },
  { name: 'Evening', hour: 18 },
];

/** Which part of the day a stored hour belongs to: the nearest one. */
export function partOf(hour: number | null): number | null {
  if (hour === null) return null;
  const hours = DAY_PARTS.map((d) => d.hour).filter((h) => h !== null);
  return hours.reduce((best, h) => (Math.abs(h - hour) < Math.abs(best - hour) ? h : best));
}

/** Returns clean settings, or null when a stored or imported value is not usable. */
export function readSettings(value: unknown): Settings | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const hour = v.nudgeHour;
  if (typeof v.business !== 'string' || v.business.length > 80) return null;
  if (typeof v.currency !== 'string' || !/^([A-Z]{3})?$/.test(v.currency)) return null;
  if (
    typeof v.overdueDays !== 'number' ||
    !Number.isInteger(v.overdueDays) ||
    v.overdueDays < 1 ||
    v.overdueDays > 365
  ) {
    return null;
  }
  if (typeof v.nudgeOverdue !== 'boolean' || typeof v.nudgeTally !== 'boolean') return null;
  if (
    hour !== null &&
    !(typeof hour === 'number' && Number.isInteger(hour) && hour >= 0 && hour <= 23)
  )
    return null;
  return {
    business: v.business,
    currency: v.currency,
    overdueDays: v.overdueDays,
    nudgeOverdue: v.nudgeOverdue,
    nudgeTally: v.nudgeTally,
    nudgeHour: hour,
  };
}
