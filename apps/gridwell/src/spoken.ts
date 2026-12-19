/** English spoken phrases, kept as the reference the i18n table is tested against. The UI uses `./i18n`. */
import { spokenDuration } from './i18n/index.ts';
import { en } from './i18n/locales/en.ts';

/** "4 minutes 28 seconds", "1 hour 2 minutes 3 seconds", "0 seconds". Floors to whole seconds; negative or non-finite is 0. */
export function spokenTime(ms: number): string {
  return spokenDuration(ms, en);
}

/** "No mistakes", "1 mistake", "3 mistakes". */
export function mistakesLabel(n: number): string {
  return en.mistakesSpoken(n);
}
