import { t } from '../i18n';
import { recheckDueAt, RECHECK_MINUTES, type Reading } from '../domain/readings.ts';
import { askForNotifications, cancelWhere, countPending, schedule } from './notifications.ts';

export type RecheckResult = 'scheduled' | 'denied' | 'failed';

/**
 * Schedules one local notification for the recheck of an out-of-range reading. Permission is asked for only
 * when the person taps the recheck button. If it is declined the app keeps working and says so.
 */
export async function scheduleRecheck(reading: Reading, unitName: string, now = Date.now()): Promise<RecheckResult> {
  try {
    if (!(await askForNotifications())) return 'denied';
    await schedule({
      title: t('reminder.title', { unit: unitName }),
      body: t('reminder.body', { minutes: RECHECK_MINUTES }),
      fireAt: Math.max(recheckDueAt(reading), now + 5_000),
      data: { kind: 'recheck', readingId: reading.id, unitId: reading.unitId },
    });
    return 'scheduled';
  } catch {
    return 'failed';
  }
}

/** Cancels the pending reminder for a reading once its recheck has been logged. Never throws. */
export async function cancelRecheckFor(readingId: string): Promise<void> {
  try {
    await cancelWhere((data) => data.readingId === readingId);
  } catch {
    // Reminders are an enhancement; a failure to cancel must not block a save.
  }
}

/** Drops rechecks whose reading is gone: those of one deleted unit, or all of them after a restore. Never throws. */
export async function dropRechecks(unitId?: string): Promise<void> {
  try {
    await cancelWhere((data) => data.kind === 'recheck' && (unitId === undefined || data.unitId === unitId));
  } catch {
    // The records are already changed; a reminder that could not be cancelled must not report that as a failure.
  }
}

export async function pendingRecheckCount(): Promise<number> {
  try {
    return await countPending('recheck');
  } catch {
    return 0;
  }
}

export async function cancelAllRechecks(): Promise<void> {
  await cancelWhere((data) => data.kind === 'recheck');
}

/** Removes every reminder this app scheduled, for "Delete all records". */
export async function cancelEverything(): Promise<void> {
  await cancelWhere(() => true);
}
