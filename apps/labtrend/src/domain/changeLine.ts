import { en } from '../i18n/locales/en.ts';
import type { Strings } from '../i18n/types.ts';

/**
 * The change sentence under the latest value, e.g. "Down 0.3 (-5.26%) since 3 Mar 2026". The word carries the
 * direction, so the amount is shown without a sign. `percent` is already formatted (or empty when not shown).
 */
export function changeSentence(direction: 'up' | 'down', amountText: string, percent: string, since: string, s: Strings = en): string {
  return s.changeSince(direction, amountText.replace(/^[+\-−]/, ''), percent, since);
}
