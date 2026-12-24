import { Alert } from 'react-native';
import { randomUUID } from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import type { Backup } from '../domain/backup.ts';
import * as book from '../domain/book.ts';
import type { Result } from '../domain/book.ts';
import { dayOf, type Day } from '../domain/days.ts';
import type { Settings } from '../domain/settings.ts';
import type { Line, Test } from '../domain/types.ts';
import { sweep } from '../services/files.ts';
import { replan } from '../services/nudger.ts';
import { FAULTS, NOT_SAVED } from '../words.ts';
import { current, save, type Change } from './ledger.ts';
import { review } from './review.ts';

export const newId = (): string => randomUUID();
export const today = (): Day => dayOf(new Date());

function keep(change: Change): boolean {
  if (save(change) === 'saved') {
    replan();
    return true;
  }
  Alert.alert(NOT_SAVED.title, NOT_SAVED.full);
  return false;
}

/** Feedback for something the owner saved. A phone without a motor misses nothing. */
const thud = (): void => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
};

/** Every change to a test comes through here: refused in words, or saved. */
function change(work: (tests: readonly Test[]) => Result): boolean {
  const result = work(current().tests);
  if (!result.ok) {
    Alert.alert(NOT_SAVED.title, FAULTS[result.fault]);
    return false;
  }
  if (!keep({ put: [result.changed] })) return false;
  thud();
  return true;
}

/** Puts a new test in the book. */
export const startTest = (test: Test): boolean =>
  change((tests) => book.saveTest(tests, { ...test, touchedOn: today() }));
export const editTest = (id: string, details: book.Details): boolean =>
  change((tests) => book.editTest(tests, id, details, today()));
export const weigh = (id: string, line: Line): boolean =>
  change((tests) => book.addLine(tests, id, line, today()));
export const saveLine = (id: string, line: Line): boolean =>
  change((tests) => book.saveLine(tests, id, line, today()));
export const removeLine = (id: string, lineId: string): boolean =>
  change((tests) => book.removeLine(tests, id, lineId, today()));
export const setPrice = (id: string, lineId: string, price: number | null): boolean =>
  change((tests) => book.setPrice(tests, id, lineId, price, today()));
export const reopenTicket = (id: string): boolean =>
  change((tests) => book.reopen(tests, id, today()));

export function closeTicket(id: string): boolean {
  const before = current().tests.find((t) => t.id === id);
  if (!change((tests) => book.close(tests, id, today()))) return false;
  if (before?.closedOn === null) review.completed();
  return true;
}

export const deleteTest = (id: string): boolean => keep({ drop: id });

/** The page shows the new value; no haptic for a switch. An empty patch keeps the settings as they are shown. */
export function changeSettings(patch: Partial<Settings>): boolean {
  const { settings, settingsLost } = current();
  // The switches that were lost may have been off. Changing something else must not turn them on.
  const aside = settingsLost && !patch.nudges && Object.keys(patch).length > 0;
  const quiet = aside ? { nudges: { open: false, under: false, stale: false } } : {};
  return keep({ settings: { ...settings, ...quiet, ...patch } });
}

/** The file has been read and found right in every part. Tests and settings change together or not at all. */
export function takeBackup({ tests, settings, savedAt }: Backup): boolean {
  if (!keep({ all: tests, settings, copiedOn: dayOf(new Date(savedAt)) })) return false;
  sweep();
  thud();
  return true;
}

/** A backup file was made and offered. Whether it was kept the phone does not tell, and Settings says so. */
export const noteBackup = (): boolean => keep({ copiedOn: today() });
