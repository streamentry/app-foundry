import { getCalendars } from 'expo-localization';
import { dateKey, type DateKey } from '../domain/dates.ts';
import { clockText, fullDate, longDate, minuteText, nearDay, shortDate, weekdayText, type DisplaySettings } from '../domain/display.ts';
import { language, region, t } from '../i18n';

function deviceUses24Hours(): boolean {
  try {
    return getCalendars()[0]?.uses24hourClock ?? true;
  } catch {
    return true;
  }
}

/** The app language with the device's region ("en" in the UK gives "en-GB"), read once at start-up. */
export const DISPLAY: DisplaySettings = {
  locale: region && !language.startsWith('pt') ? `${language}-${region}` : language,
  hour24: deviceUses24Hours(),
};

export const clock = (ms: number): string => clockText(ms, DISPLAY);
export const minuteClock = (minute: number): string => minuteText(minute, DISPLAY);
export const dayLong = (key: DateKey): string => longDate(key, DISPLAY);
export const dayFull = (key: DateKey): string => fullDate(key, DISPLAY);

/** "Today", "Yesterday" or "Wed, Dec 23". */
export function dayTitle(key: DateKey, today: DateKey): string {
  const near = nearDay(key, today);
  return near === 0 ? t('day.today') : near === 1 ? t('day.yesterday') : shortDate(key, today, DISPLAY);
}

/** A clock time, with the weekday in front when it is not today. */
export function when(ms: number, today: DateKey): string {
  return dateKey(new Date(ms)) === today ? clock(ms) : `${weekdayText(ms, DISPLAY)} ${clock(ms)}`;
}

/** A clock time, with "Yesterday" or the date in front when it is not today. */
export function moment(ms: number, today: DateKey): string {
  const key = dateKey(new Date(ms));
  return key === today ? clock(ms) : `${dayTitle(key, today)}, ${clock(ms)}`;
}
