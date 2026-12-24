import { Alert } from 'react-native';
import { LedgerError } from './domain/ledger.ts';
import { LEDGER_MESSAGES } from './domain/messages.ts';
import { sameFigure } from './domain/money.ts';
import type { Settings } from './domain/settings.ts';
import type { Book } from './domain/types.ts';
import { refreshReminders } from './services/reminders.ts';
import { commit, getSnapshot } from './store.ts';

export const notSaved = (): void =>
  Alert.alert('Not saved', 'The phone refused to write it. Free up some storage, then try again.');

/** Applies one change to the saved book. Whatever stops it is said in plain words, and nothing moves. */
export function change(next: (book: Book) => Book): boolean {
  let book: Book;
  try {
    book = next(getSnapshot().book);
  } catch (e) {
    Alert.alert(
      'Not saved',
      e instanceof LedgerError ? LEDGER_MESSAGES[e.code] : 'Something went wrong. Try again.',
    );
    return false;
  }
  if (!commit({ book })) {
    notSaved();
    return false;
  }
  refreshReminders();
  return true;
}

/** Settings that decide whether, when or about what a reminder is sent. */
const REMINDER_KEYS: readonly (keyof Settings)[] = [
  'overdueDays',
  'nudgeOverdue',
  'nudgeTally',
  'nudgeHour',
];

export function changeSettings(patch: Partial<Settings>): boolean {
  if (!commit({ settings: { ...getSnapshot().settings, ...patch } })) {
    notSaved();
    return false;
  }
  if (REMINDER_KEYS.some((key) => key in patch)) refreshReminders();
  return true;
}

/** Changes the currency and keeps every reference value at the figure the owner typed. Both are saved together or not at all. */
export function changeCurrency(currency: string): boolean {
  const { book, settings } = getSnapshot();
  const types = book.types.map((t) =>
    t.depositMinor === null
      ? t
      : { ...t, depositMinor: sameFigure(t.depositMinor, settings.currency, currency) },
  );
  if (commit({ book: { ...book, types }, settings: { ...settings, currency } })) return true;
  notSaved();
  return false;
}
