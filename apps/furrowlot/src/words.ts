import type { IconName } from '@foundry/icons';
import { addDays, atHour } from './domain/dates.ts';
import type { OutletKind } from './domain/types.ts';
import { dateLocale } from './region.ts';

/** Each kind of destination has a word and a symbol; neither stands alone. */
export const KINDS: Readonly<
  Record<OutletKind, { readonly label: string; readonly icon: IconName }>
> = {
  market: { label: 'Market', icon: 'cart' },
  box: { label: 'Box scheme', icon: 'box' },
  restaurant: { label: 'Restaurant', icon: 'business' },
  donated: { label: 'Donated', icon: 'people' },
  culled: { label: 'Culled', icon: 'refuse' },
};

/** "Thu 24 Dec", or Today and Yesterday when that is what it is. */
export function dayWords(day: string, today: string): string {
  if (day === today) return 'Today';
  if (day === addDays(today, -1)) return 'Yesterday';
  try {
    const sameYear = day.slice(0, 4) === today.slice(0, 4);
    return new Date(atHour(day, 12)).toLocaleDateString(dateLocale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      ...(sameYear ? {} : { year: 'numeric' }),
    });
  } catch {
    return day;
  }
}

/** "Thursday 24 December", for the head of the day's page. */
export function longDay(day: string): string {
  try {
    return new Date(atHour(day, 12)).toLocaleDateString(dateLocale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  } catch {
    return day;
  }
}

/** The day inside a sentence: "today", "yesterday", or the date as it is written. */
export function dayInSentence(day: string, today: string): string {
  const words = dayWords(day, today);
  return day === today || day === addDays(today, -1) ? words.toLowerCase() : words;
}

export function clockWords(ms: number): string {
  try {
    return new Date(ms).toLocaleTimeString(dateLocale, { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '';
  }
}

export const plural = (n: number, one: string, many = `${one}s`): string =>
  `${n} ${n === 1 ? one : many}`;
/** A share of the whole as "6.7%". */
export const percent = (share: number): string => `${Math.round(share * 1000) / 10}%`;
