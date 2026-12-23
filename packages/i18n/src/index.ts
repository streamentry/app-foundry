import { getLocales } from 'expo-localization';

export * from './core';

/** The device's preferred language tags, best first (per-app language on iOS 13+ and Android 13+ included). */
export function deviceLanguageTags(): string[] {
  try {
    return getLocales().map((l) => l.languageTag);
  } catch {
    return ['en'];
  }
}

/** Two-letter region of the device ("US"), or null when it reports none. */
export function deviceRegion(): string | null {
  try {
    return getLocales()[0]?.regionCode ?? null;
  } catch {
    return null;
  }
}
