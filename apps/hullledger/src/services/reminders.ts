import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getPreference, loadAll, setPreference } from '../data/repository';
import { dateKey, equipmentName, reminderMoment, serviceName, summarizeFleet, type DateKey } from '../domain';

const SOURCE = 'hullledger';
const CHANNEL = 'due-dates';
const PREF = 'reminders-enabled';
/** iOS keeps at most 64 pending local notifications per app; leave headroom. */
const MAX_PENDING = 60;
const REMIND_HOUR = 9;
const SERVICE_LEADS = [7, 0] as const;
const EXPIRY_LEADS = [30, 0] as const;

interface Planned {
  readonly date: DateKey;
  readonly lead: number;
  readonly title: string;
  readonly body: string;
  readonly ref: string;
}

export async function remindersEnabled(): Promise<boolean> {
  return (await getPreference(PREF)) === 'true';
}

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Service and expiry dates', importance: Notifications.AndroidImportance.DEFAULT });
}

async function cancelOurs(): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled.filter((n) => n.content.data?.source === SOURCE).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

async function permitted(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

/** Date-based limits only: an hours limit cannot be predicted in time, so it never schedules a reminder. */
async function plan(now: Date): Promise<Planned[]> {
  const fleet = summarizeFleet(await loadAll(), dateKey(now));
  const planned: Planned[] = [];
  for (const v of fleet) {
    for (const s of v.services) {
      if (!s.dueDate) continue;
      for (const lead of SERVICE_LEADS) {
        planned.push({
          date: s.dueDate, lead, ref: s.item.id,
          title: lead === 0 ? `${serviceName(s.item)} is due today` : `${serviceName(s.item)} is due in a week`,
          body: `${v.vessel.name} · by your ${s.item.intervalMonths}-month interval (${s.dueDate}). Log it in HullLedger when done.`,
        });
      }
    }
    for (const e of v.equipment) {
      for (const lead of EXPIRY_LEADS) {
        planned.push({
          date: e.item.expires, lead, ref: e.item.id,
          title: lead === 0 ? `${equipmentName(e.item)}: expiry date today` : `${equipmentName(e.item)}: expiry date in 30 days`,
          body: `${v.vessel.name} · the expiry date you entered is ${e.item.expires}.`,
        });
      }
    }
  }
  return planned
    .map((p) => ({ ...p, at: reminderMoment(p.date, p.lead, REMIND_HOUR) }))
    .filter((p) => p.at.getTime() > now.getTime())
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX_PENDING);
}

/** Local notifications only: no push token, server or tracking. Safe to call after every edit. */
export async function syncReminders(isPro: boolean, now = new Date()): Promise<number> {
  if (!isPro || !(await remindersEnabled()) || !(await permitted())) {
    await cancelOurs().catch(() => undefined);
    return 0;
  }
  await ensureChannel();
  await cancelOurs();
  const planned = await plan(now);
  for (const p of planned) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, data: { source: SOURCE, ref: p.ref } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderMoment(p.date, p.lead, REMIND_HOUR),
        ...(Platform.OS === 'android' ? { channelId: CHANNEL } : {}),
      },
    });
  }
  return planned.length;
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
