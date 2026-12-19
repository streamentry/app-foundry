import { en } from '../i18n/locales/en.ts';
import type { Strings } from '../i18n/types.ts';

/** Spoken after a save, e.g. "HbA1c 5.7 % saved for 3 Mar 2026". An empty unit is left out. */
export function savedAnnouncement(testName: string, valueText: string, unit: string, dateText: string, s: Strings = en): string {
  const head = [testName, valueText, unit].map((part) => part.trim()).filter((part) => part !== '').join(' ');
  return s.savedAnnouncement(head, dateText.trim());
}
