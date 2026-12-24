import { regionOf } from './domain/settings.ts';

/** The region the phone is set to, such as US, or null when it cannot be told. Read once. */
export const deviceRegion: string | null = (() => {
  try {
    return regionOf(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return null;
  }
})();
/** Dates are written in English, in the order of the phone's region. */
export const dateLocale: string = deviceRegion ? `en-${deviceRegion}` : 'en';
