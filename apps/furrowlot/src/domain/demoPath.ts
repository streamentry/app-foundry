import { addDays } from './dates.ts';

/** `day=today` or `day=today-9` as a whole query value. A lot is named by its harvest day, which moves with the calendar. */
const DAY_WORD = /([?&]day=)today(?:-(\d{1,2}))?(?=&|$)/g;

/**
 * The in-app route a screenshot launch asked for, or null when there is nothing to open: no value, the first
 * screen itself, or anything that is not a path inside the app. Sample records are dated back from today, so a
 * route written once in store/shots.json names a day as `today-N` and gets the real date here.
 */
export function demoPath(route: unknown, today: string): string | null {
  if (typeof route !== 'string' || !/^\/[^/]/.test(route)) return null;
  return route.replace(
    DAY_WORD,
    (_all, key: string, ago?: string) => `${key}${addDays(today, -Number(ago ?? 0))}`,
  );
}
