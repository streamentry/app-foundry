import type { NudgeKind } from './nudgeLines.ts';

/** What the owner chose. Each kind of nudge has its own switch. */
export type Prefs = Readonly<Record<NudgeKind, boolean>> & {
  /** Hour of the day for a nudge; null follows the hour the app is usually opened. */
  readonly hour: number | null;
  /** Printed at the top of a map. */
  readonly company: string;
};
export const FIRST_PREFS: Prefs = Object.freeze({
  gaps: true,
  unsent: true,
  copy: true,
  hour: null,
  company: '',
});
export const COMPANY_MOST = 80;

export function readPrefs(v: unknown): Prefs | null {
  if (typeof v !== 'object' || v === null) return null;
  const { gaps, unsent, copy, hour, company } = v as Record<string, unknown>;
  if (typeof gaps !== 'boolean' || typeof unsent !== 'boolean' || typeof copy !== 'boolean')
    return null;
  if (typeof company !== 'string' || company.length > COMPANY_MOST) return null;
  if (hour === null) return { gaps, unsent, copy, hour, company };
  if (typeof hour !== 'number' || !Number.isInteger(hour) || hour < 0 || hour > 23) return null;
  return { gaps, unsent, copy, hour, company };
}
