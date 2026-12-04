import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, listCertifications, listCycles, listEntries, setPreference } from '../data/repository';
import { addDays, behindFrom, dateKey, daysBetween, fromDateKey, summarize, type DateKey } from '../domain/certs';

const SOURCE = 'certoak';
const CHANNEL = 'cert-deadlines';
const PREF = 'reminders-enabled';
/** iOS keeps at most 64 pending local notifications per app; stay well under. */
const MAX_PENDING = 48;
const REMIND_HOUR = 9;
const CYCLE_LEAD_DAYS = [90, 30, 7, 0] as const;
const FEE_LEAD_DAYS = [14, 0] as const;

export interface PlannedReminder {
  readonly key: string;
  readonly on: DateKey;
  readonly title: string;
  readonly body: string;
  readonly certId: string;
}

export async function remindersEnabled(): Promise<boolean> {
  return (await getPreference(PREF)) === 'true';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Certification deadlines',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

async function cancelOurs(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.source === SOURCE)
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

async function permitted(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

function leadText(lead: number): string {
  return lead === 0 ? 'today' : lead === 7 ? 'in a week' : `in ${lead} days`;
}

/** Builds the reminder plan from current records: cycle end, fee due and the day pace would slip behind. */
async function plan(today: DateKey): Promise<PlannedReminder[]> {
  const [certs, cycles, entries] = await Promise.all([listCertifications(), listCycles(), listEntries()]);
  const out: PlannedReminder[] = [];
  for (const s of summarize(certs, cycles, entries, today)) {
    const name = s.cert.name;
    if (s.progress) {
      const { cycle } = s.progress;
      for (const lead of CYCLE_LEAD_DAYS) {
        out.push({
          key: `end-${lead}`, on: addDays(cycle.end, -lead), certId: s.cert.id,
          title: `${name}: cycle ends ${leadText(lead)}`,
          body: `Your cycle ends ${cycle.end}. Check your log and your issuer's own renewal steps.`,
        });
      }
      const slip = behindFrom(cycle, s.progress.loggedQuarters, today);
      if (slip) {
        out.push({
          key: 'pace', on: slip, certId: s.cert.id,
          title: `${name}: falling behind pace`,
          body: 'Without new credits logged, this cycle is now behind your straight-line pace.',
        });
      }
    }
    if (s.cert.feeDue) {
      for (const lead of FEE_LEAD_DAYS) {
        out.push({
          key: `fee-${lead}`, on: addDays(s.cert.feeDue, -lead), certId: s.cert.id,
          title: `${name}: fee due ${leadText(lead)}`,
          body: `You noted a fee due on ${s.cert.feeDue}.`,
        });
      }
    }
  }
  return out.filter((r) => daysBetween(today, r.on) >= 0).sort((a, b) => a.on.localeCompare(b.on));
}

/** Local notifications only: no push token, server or tracking. Safe to call after every edit. */
export async function syncReminders(isPro: boolean, now = new Date()): Promise<number> {
  if (!isPro || !(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  let count = 0;
  for (const r of await plan(dateKey(now))) {
    if (count >= MAX_PENDING) break;
    const fireAt = fromDateKey(r.on);
    fireAt.setHours(REMIND_HOUR, 0, 0, 0);
    if (fireAt.getTime() <= now.getTime()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, data: { source: SOURCE, certId: r.certId, kind: r.key } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
    count++;
  }
  return count;
}

/** Asks for permission at the point of need. Returns false if the owner declines. */
export async function enableReminders(isPro: boolean): Promise<boolean> {
  await ensureChannel();
  const allowed = (await permitted()) || (await Notifications.requestPermissionsAsync()).granted;
  if (!allowed) return false;
  await setPreference(PREF, 'true');
  await syncReminders(isPro);
  return true;
}

export async function disableReminders(): Promise<void> {
  await setPreference(PREF, 'false');
  await cancelOurs();
}
