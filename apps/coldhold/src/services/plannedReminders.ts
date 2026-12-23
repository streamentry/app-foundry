import { getPreference, readingsBetween, setPreference } from '../data/repository.ts';
import { MS_PER_HOUR } from '../domain/dates.ts';
import { shortList } from '../domain/display.ts';
import { mergeHistory, parseHistory, planChecks, planNudges, type CheckReminder, type Nudge } from '../domain/reminderPlan.ts';
import { anyReminder, type ReminderSettings } from '../domain/reminderSettings.ts';
import type { Reading } from '../domain/readings.ts';
import { encodeQueue } from '../domain/round.ts';
import { formatTemp, formatTenths, scaleForRegion, type TempScale } from '../domain/temperature.ts';
import type { HoldUnit } from '../domain/units.ts';
import { region, t, tn } from '../i18n';
import { NUDGE_KEYS } from '../i18n/nudgeKeys.ts';
import { cancelWhere, notificationsAllowed, schedule, type ReminderNote } from './notifications.ts';

const PREF_HISTORY = 'nudge-history';
/** How far back follow-ups look, for the usual time of day and the week's count. */
export const RECENT_MS = 14 * 24 * MS_PER_HOUR;

export interface ReminderInput {
  readonly units: readonly HoldUnit[];
  readonly latest: ReadonlyMap<string, Reading>;
  readonly reminders: ReminderSettings;
  readonly savedScale: TempScale | null;
}

function checkNote(check: CheckReminder, units: readonly HoldUnit[]): ReminderNote {
  const names = check.unitIds.map((id) => units.find((u) => u.id === id)?.name ?? '').filter(Boolean);
  return {
    title: tn('notify.checks', names.length),
    body: shortList(names, t('list.sep'), 3),
    fireAt: check.fireAt,
    data: { kind: 'check', round: encodeQueue(check.unitIds) },
  };
}

function nudgeNote(nudge: Nudge, units: readonly HoldUnit[], scale: TempScale): ReminderNote {
  const keys = NUDGE_KEYS[nudge.trigger];
  const vars = {
    unit: units.find((u) => u.id === nudge.unitId)?.name ?? '',
    temp: nudge.tenths === null ? '' : formatTemp(nudge.tenths, scale),
    // A difference has no offset: tenths of °C times 9/5 is tenths of °F.
    moved: nudge.moved === null ? '' : `${formatTenths(Math.round(scale === 'F' ? (nudge.moved * 9) / 5 : nudge.moved))}°${scale}`,
    readings: nudge.readings,
    out: nudge.out,
  };
  return {
    title: t(keys.title, vars),
    body: t(keys.lines[nudge.line - 1] ?? keys.title, vars),
    fireAt: nudge.fireAt,
    data: { kind: 'nudge', trigger: nudge.trigger, unitId: nudge.unitId ?? '' },
  };
}

async function sync({ units, latest, reminders, savedScale }: ReminderInput): Promise<void> {
  const planned = (data: Readonly<Record<string, unknown>>): boolean => data.kind === 'check' || data.kind === 'nudge';
  const now = Date.now();
  const history = parseHistory(await getPreference(PREF_HISTORY));
  if (!anyReminder(reminders) || !(await notificationsAllowed())) {
    await cancelWhere(planned);
    if (history.length > 0) await setPreference(PREF_HISTORY, JSON.stringify(mergeHistory(history, [], now)));
    return;
  }
  const recent = await readingsBetween(now - RECENT_MS, now + 1);
  const nudges = planNudges({ units, latest, recent, settings: reminders, history, now });
  const checks = planChecks({ units, latest, settings: reminders, now });
  const scale = savedScale ?? scaleForRegion(region);
  await cancelWhere(planned);
  for (const note of [...checks.map((c) => checkNote(c, units)), ...nudges.map((n) => nudgeNote(n, units, scale))]) await schedule(note);
  await setPreference(PREF_HISTORY, JSON.stringify(mergeHistory(history, nudges, now)));
}

let queue: Promise<void> = Promise.resolve();

/** Replaces the planned reminders with what the records say now. Runs one at a time and never throws. */
export function syncReminders(input: ReminderInput): Promise<void> {
  queue = queue.then(() => sync(input)).catch(() => undefined);
  return queue;
}
