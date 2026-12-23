import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { t } from '../i18n';

const SOURCE = 'coldhold';

/** Kinds of reminder ColdHold schedules. Rechecks keep their own channel so they can stay loud on Android. */
export type ReminderKind = 'recheck' | 'check' | 'nudge';
export type ReminderData = Readonly<Record<string, string>> & { readonly kind: ReminderKind };

const CHANNELS: Readonly<Record<ReminderKind, { id: string; name: () => string; importance: Notifications.AndroidImportance }>> = {
  recheck: { id: 'rechecks', name: () => t('reminder.channel'), importance: Notifications.AndroidImportance.HIGH },
  check: { id: 'checks', name: () => t('reminders.checks'), importance: Notifications.AndroidImportance.HIGH },
  nudge: { id: 'followups', name: () => t('reminders.followUps'), importance: Notifications.AndroidImportance.DEFAULT },
};

/** Show a reminder as a banner even while the app is open. Call once at startup. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function notificationsAllowed(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
}

async function openChannel(kind: ReminderKind): Promise<void> {
  const { id, name, importance } = CHANNELS[kind];
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(id, { name: name(), importance });
}

/** Asks only when the person has just switched something on. Android 13 shows no prompt before a channel exists. */
export async function askForNotifications(): Promise<boolean> {
  await openChannel('check');
  return (await notificationsAllowed()) || (await Notifications.requestPermissionsAsync()).granted;
}

export interface ReminderNote { readonly title: string; readonly body: string; readonly fireAt: number; readonly data: ReminderData }

export async function schedule({ title, body, fireAt, data }: ReminderNote): Promise<void> {
  await openChannel(data.kind);
  await Notifications.scheduleNotificationAsync({
    content: { title, body, data: { source: SOURCE, ...data } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(fireAt),
      ...(Platform.OS === 'android' ? { channelId: CHANNELS[data.kind].id } : {}),
    },
  });
}

interface Pending { readonly id: string; readonly data: Readonly<Record<string, unknown>> }

async function pending(): Promise<Pending[]> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.map((n) => ({ id: n.identifier, data: n.content.data ?? {} })).filter((n) => n.data.source === SOURCE);
}

export async function countPending(kind: ReminderKind): Promise<number> {
  return (await pending()).filter((n) => n.data.kind === kind).length;
}

export async function cancelWhere(match: (data: Readonly<Record<string, unknown>>) => boolean): Promise<void> {
  const mine = (await pending()).filter((n) => match(n.data));
  await Promise.all(mine.map((n) => Notifications.cancelScheduledNotificationAsync(n.id)));
}

/** The data of a tapped ColdHold notification, or null for anything else. */
export function tappedData(response: Notifications.NotificationResponse | null | undefined): Readonly<Record<string, unknown>> | null {
  const data = response?.notification.request.content.data;
  return data && data.source === SOURCE ? data : null;
}
