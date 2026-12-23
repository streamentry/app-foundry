import type { DateKey } from './dates.ts';
import { addDays, fromDateKey } from './dates.ts';

/**
 * On-screen dates and times. Stored data, CSV and file names keep ISO dates and a 24-hour clock; screens and the PDF
 * report use these. Digits are always 0 to 9 and the calendar is always Gregorian, so a time on screen can be matched
 * with the exported log in every language.
 */
export interface DisplaySettings {
  /** BCP 47 tag for words and order, such as "en-GB". */
  readonly locale: string;
  readonly hour24: boolean;
}

/** Code points of zero in the digit sets a locale may use by default. */
const ZEROS = [
  0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0xed0, 0x1040,
  0x17e0,
] as const;

export function latinDigits(text: string): string {
  return text.replace(/\p{Nd}/gu, (ch) => {
    const code = ch.codePointAt(0) ?? 0;
    const zero = ZEROS.find((z) => code >= z && code <= z + 9);
    return zero === undefined ? ch : String(code - zero);
  });
}

const resolvedTag = (tag: string): string => new Intl.DateTimeFormat(tag).resolvedOptions().locale;

/**
 * The locale to format with. For a pair that is not in its list, such as "de-GB", Android ignores the language as well and
 * uses the device's own locale. So the region stays only when the engine confirms the whole tag.
 */
export function usableLocale(
  locale: string,
  resolve: (tag: string) => string = resolvedTag,
): string {
  try {
    if (resolve(locale) === locale) return locale;
  } catch {
    // An engine that refuses the tag is treated like one that does not know it.
  }
  return locale.replace(/-(?:[A-Z]{2}|\d{3})$/, '');
}

const usable = new Map<string, string>();
const cache = new Map<string, Intl.DateTimeFormat>();

function format(locale: string, options: Intl.DateTimeFormatOptions, date: Date): string {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = cache.get(key);
  if (!formatter) {
    const tag = usable.get(locale) ?? usableLocale(locale);
    usable.set(locale, tag);
    formatter = new Intl.DateTimeFormat(`${tag}-u-ca-gregory-nu-latn`, options);
    cache.set(key, formatter);
  }
  return latinDigits(formatter.format(date));
}

/** "2:05 PM" or "14:05", following the device's clock setting. */
export function clockText(ms: number, { locale, hour24 }: DisplaySettings): string {
  const d = new Date(ms);
  if (hour24)
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return format(locale, { hour: 'numeric', minute: '2-digit', hour12: true }, d);
}

/** Minutes after midnight as a clock time, for kitchen hours. */
export function minuteText(minute: number, settings: DisplaySettings): string {
  return clockText(new Date(2026, 0, 15, Math.floor(minute / 60), minute % 60).getTime(), settings);
}

/** "Wednesday, December 23". */
export function longDate(key: DateKey, { locale }: DisplaySettings): string {
  return format(locale, { weekday: 'long', month: 'long', day: 'numeric' }, fromDateKey(key));
}

/** "Wed, Dec 23", with the year when it is not the current one. */
export function shortDate(key: DateKey, today: DateKey, { locale }: DisplaySettings): string {
  const year = key.slice(0, 4) === today.slice(0, 4) ? {} : { year: 'numeric' as const };
  return format(
    locale,
    { weekday: 'short', month: 'short', day: 'numeric', ...year },
    fromDateKey(key),
  );
}

/** "Dec 23, 2026", for reports and date fields. */
export function fullDate(key: DateKey, { locale }: DisplaySettings): string {
  return format(locale, { year: 'numeric', month: 'short', day: 'numeric' }, fromDateKey(key));
}

/** "Thu" for a moment on another day than `today`. */
export function weekdayText(ms: number, { locale }: DisplaySettings): string {
  return format(locale, { weekday: 'short' }, new Date(ms));
}

/** Days ago for headings: 0 today, 1 yesterday, null for anything else. */
export function nearDay(key: DateKey, today: DateKey): 0 | 1 | null {
  if (key === today) return 0;
  return key === addDays(today, -1) ? 1 : null;
}

/** Up to `max` names, then "+2" for the rest. */
export function shortList(names: readonly string[], separator: string, max = 2): string {
  const rest = names.length - max;
  const shown = names.slice(0, max).join(separator);
  return rest > 0 ? `${shown} +${rest}` : shown;
}
