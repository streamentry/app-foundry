import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { dayOf } from '../domain/days.ts';
import { remember, settle, usualHour, visit, type NudgeMemory } from '../domain/nudgeMemory.ts';
import { planNudge, type Nudge } from '../domain/nudges.ts';
import { ownPart } from '../domain/sample.ts';
import { current, isDemo, save } from '../state/keep.ts';

/**
 * There is one slot for a nudge on the phone. After anything changes, the slot is made to hold what the stash asks for
 * now: the same nudge is left alone, another one replaces it, and none empties it.
 */
const SLOT = 'next-nudge';
const CHANNEL = 'yarn';

const SILENT = {
  shouldShowBanner: false,
  shouldShowList: false,
  shouldPlaySound: false,
  shouldSetBadge: false,
};
Notifications.setNotificationHandler({ handleNotification: async () => SILENT });

const note = (next: (m: NudgeMemory) => NudgeMemory): void => {
  const before = current().memory;
  const after = next(before);
  if (after !== before) save({ memory: after });
};

/** What the phone's own settings say now. The owner may have changed them since the yes. */
export const phoneAllows = async (): Promise<boolean> =>
  (await Notifications.getPermissionsAsync()).granted;

/** What should be waiting, going by the stash, the owner's answer and the phone's. */
async function wanted(now: number): Promise<Nudge | null> {
  // Lost settings may have had nudges switched off, so nothing is sent on the strength of the usual ones.
  const silent = current().memory.answer !== 'yes' || current().settingsLost;
  if (silent || !(await phoneAllows())) return null;
  const { stash, settings, memory } = current();
  const today = dayOf(new Date(now));
  return planNudge({
    // The sample is nobody's yarn.
    stash: ownPart(stash, (i) => `own-${i}`),
    today,
    now,
    lastVisit: memory.lastVisit ?? today,
    usualHour: usualHour(memory.hours),
    settings,
    history: memory.history,
    allowed: true,
  });
}

/**
 * iOS keeps to the clock on the wall, so a nudge for seven stays at seven after a flight. Android only takes a moment in
 * time (see QA.md).
 */
function timeOf({ at, day }: Nudge): Notifications.SchedulableNotificationTriggerInput {
  const { SchedulableTriggerInputTypes: Type } = Notifications;
  if (Platform.OS !== 'ios') return { type: Type.DATE, date: new Date(at), channelId: CHANNEL };
  const [year, month, date] = day.split('-').map(Number);
  const hour = new Date(at).getHours();
  return { type: Type.CALENDAR, repeats: false, year, month, day: date, hour, minute: 0 };
}

async function fillSlot(): Promise<void> {
  if (current().phase !== 'ready') return;
  const now = Date.now();
  note((m) => settle(m, now));
  const nudge = await wanted(now);
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const there = all.find((n) => n.identifier === SLOT);
  if (nudge === null) {
    if (there) await Notifications.cancelScheduledNotificationAsync(SLOT);
  } else if (
    there?.content.title !== nudge.title ||
    there.content.body !== nudge.body ||
    current().memory.waiting?.at !== nudge.at
  ) {
    const { title, body, kind, subject } = nudge;
    await Notifications.scheduleNotificationAsync({
      identifier: SLOT,
      content: { title, body, data: { kind, subject } },
      trigger: timeOf(nudge),
    });
  }
  note((m) => remember(m, nudge));
}

let due = false;
let working = false;
/** Changes that come in while the slot is being filled lead to one more round, however many they were. */
export function planAgain(): void {
  due = !isDemo;
  if (due && !working) void work();
}
async function work(): Promise<void> {
  working = true;
  while (due) {
    due = false;
    try {
      await fillSlot();
    } catch {
      // A nudge is lost, no yarn is. The next change tries again.
    }
  }
  working = false;
}

/** The app came to the front. */
export function noteVisit(): void {
  if (isDemo || current().phase !== 'ready') return;
  note((m) => visit(m, Date.now()));
  Notifications.dismissAllNotificationsAsync().catch(() => undefined);
  planAgain();
}

const answer = (said: 'yes' | 'no'): void => {
  note((m) => ({ ...m, answer: said }));
  planAgain();
};
/** The owner said no. Asked once only. */
export const declineNudges = (): void => answer('no');

/** The owner said yes; now the phone asks its own question. False when the phone does not allow it. */
export async function acceptNudges(): Promise<boolean> {
  const granted = await askPhone().catch(() => false);
  answer(granted ? 'yes' : 'no');
  return granted;
}
async function askPhone(): Promise<boolean> {
  // Android shows its question only once there is a channel to ask for.
  if (Platform.OS === 'android')
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Yarn nudges',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  return (await phoneAllows()) || (await Notifications.requestPermissionsAsync()).granted;
}
