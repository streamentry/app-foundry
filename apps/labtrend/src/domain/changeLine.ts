/**
 * The change sentence under the latest value, e.g. "Down 0.3 (-5.26%) since 3 Mar 2026". The word carries the
 * direction, so the amount is shown without a sign. `percent` is already formatted (or empty when not shown).
 */
export function changeSentence(direction: 'up' | 'down', amountText: string, percent: string, since: string): string {
  const amount = amountText.replace(/^[+\-−]/, '');
  const pct = percent ? ` (${percent})` : '';
  return `${direction === 'up' ? 'Up' : 'Down'} ${amount}${pct} since ${since}`;
}
