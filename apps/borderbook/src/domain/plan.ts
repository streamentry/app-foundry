import { fromEpochDay, toEpochDay, type DateKey } from './dates.ts';
import { ruleDays, ruleState, usedAt } from './counting.ts';
import type { Rule, RuleState, Trip } from './types.ts';

export interface RulePreview {
  readonly ruleId: string;
  readonly name: string;
  readonly limitDays: number;
  /** Most days used in the rule's window on any date of the planned trip. */
  readonly peakUsed: number;
  readonly peakOn: DateKey | null;
  /** First date of the trip on which the rule would be over its limit. */
  readonly firstOverOn: DateKey | null;
  /** Largest number of days the planned trip adds to the window on any date of the trip. */
  readonly adds: number;
  readonly affected: boolean;
  readonly state: RuleState;
}

/**
 * Previews a planned trip against every rule. `others` is every other trip (real and planned); the candidate is
 * added to it. For each date of the planned trip the rule's window as of that date is counted, so rolling windows
 * slide and calendar-year windows reset at the new year.
 */
export function previewPlan(candidate: Trip, rules: readonly Rule[], others: readonly Trip[], today: DateKey, nearDays: number): RulePreview[] {
  const rest = others.filter((t) => t.id !== candidate.id);
  const first = toEpochDay(candidate.entry);
  const last = toEpochDay(candidate.exit ?? candidate.entry);
  return rules.map((rule) => {
    const without = ruleDays(rule, rest, today);
    const withTrip = ruleDays(rule, [...rest, candidate], today);
    let peak = -1;
    let peakOn: DateKey | null = null;
    let firstOver: DateKey | null = null;
    let adds = 0;
    for (let d = first; d <= last; d += 1) {
      const date = fromEpochDay(d);
      const used = usedAt(rule, withTrip, date);
      adds = Math.max(adds, used - usedAt(rule, without, date));
      if (used > peak) { peak = used; peakOn = date; }
      if (firstOver === null && used > rule.limitDays) firstOver = date;
    }
    const peakUsed = Math.max(0, peak);
    return {
      ruleId: rule.id, name: rule.name, limitDays: rule.limitDays, peakUsed, peakOn, firstOverOn: firstOver, adds,
      affected: adds > 0, state: ruleState(rule.limitDays - peakUsed, nearDays),
    };
  });
}

/** True when any affected rule would go over its limit. */
export const planBreaksRule = (previews: readonly RulePreview[]): boolean => previews.some((p) => p.affected && p.firstOverOn !== null);
