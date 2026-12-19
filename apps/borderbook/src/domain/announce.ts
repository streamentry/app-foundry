import { leftText, type RuleSummary } from './counting.ts';

const MAX_NAMED = 3;

/**
 * The line a screen reader speaks after a trip is saved. A rule is "changed" when its used days moved, or when it is
 * new in `after`. Planned trips never change day counts, so they get a fixed line.
 */
export function tripSavedMessage(before: readonly RuleSummary[], after: readonly RuleSummary[], planned: boolean): string {
  if (planned) return 'Planned trip saved. Day counts unchanged.';
  const usedBefore = new Map(before.map((s) => [s.rule.id, s.used]));
  const changed = after.filter((s) => usedBefore.get(s.rule.id) !== s.used);
  if (changed.length === 0) return 'Trip saved. Day counts unchanged.';
  const named = changed.slice(0, MAX_NAMED).map((s) => `${s.rule.name}: ${leftText(s.left)}.`);
  const more = changed.length - MAX_NAMED;
  const tail = more > 0 ? [`${more} more ${more === 1 ? 'rule' : 'rules'} changed.`] : [];
  return ['Trip saved.', ...named, ...tail].join(' ');
}
