import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { anyReminder, type ReminderSettings } from '../src/domain/reminderSettings.ts';
import { readingsBetween } from '../src/data/repository.ts';
import { clampFollowUp, followUpMinute } from '../src/domain/reminderPlan.ts';
import type { Reading } from '../src/domain/readings.ts';
import { t, tn } from '../src/i18n';
import { askForNotifications, notificationsAllowed } from '../src/services/notifications.ts';
import { RECENT_MS } from '../src/services/plannedReminders.ts';
import { cancelAllRechecks, pendingRecheckCount } from '../src/services/reminders.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Button, SectionLabel } from '../src/ui/components';
import { TimeField } from '../src/ui/forms';
import { Group, GroupBody, Row, SwitchRow } from '../src/ui/rows';
import { Screen } from '../src/ui/Screen';
import { useCount } from '../src/ui/useCount.ts';

type Toggle = 'checks' | 'followUps' | 'weekly';

/** Every reminder ColdHold can send, each with its own switch, and the hours it may use. */
export default function Reminders() {
  const { reminders, setReminders } = useHold();
  const count = useCount();
  const [recent, setRecent] = useState<readonly Reading[]>([]);
  const [denied, setDenied] = useState(false);
  const [rechecks, setRechecks] = useState(0);
  useEffect(() => {
    void pendingRecheckCount().then(setRechecks);
    if (anyReminder(reminders)) notificationsAllowed().then((ok) => setDenied(!ok)).catch(() => undefined);
  }, [reminders]);
  useEffect(() => {
    const now = Date.now();
    readingsBetween(now - RECENT_MS, now + 1).then(setRecent).catch(() => undefined);
  }, []);
  const update = (patch: Partial<ReminderSettings>) => void setReminders({ ...reminders, ...patch });
  const toggle = (key: Toggle) => async (on: boolean) => {
    if (on && !(await askForNotifications().catch(() => false))) { setDenied(true); return; }
    setDenied(false);
    await setReminders({ ...reminders, [key]: on });
    if (on) count('reminders_on');
  };
  const followUps = reminders.followUps || reminders.weekly;
  return (
    <Screen testID="reminders">
      {denied ? (
        <>
          <Banner tone="error" text={t('reminders.denied')} />
          <Button kind="quiet" icon="settings" label={t('reminders.openSettings')} onPress={() => void Linking.openSettings()} style={{ marginBottom: 16 }} />
        </>
      ) : null}
      <Group>
        <SwitchRow testID="toggle-checks" icon="bell" label={t('reminders.checks')} detail={t('reminders.checksDetail')} value={reminders.checks} onChange={(v) => void toggle('checks')(v)} />
        {reminders.checks ? <GroupBody><TimeField testID="open-from" label={t('reminders.opens')} minute={reminders.openFrom} onChange={(openFrom) => update({ openFrom })} /></GroupBody> : null}
        {reminders.checks ? <GroupBody><TimeField testID="open-to" label={t('reminders.closes')} minute={reminders.openTo} onChange={(openTo) => update({ openTo })} /></GroupBody> : null}
      </Group>
      <Group caption={t('reminders.limit')}>
        <SwitchRow testID="toggle-followups" icon="soon" label={t('reminders.followUps')} detail={t('reminders.followUpsDetail')} value={reminders.followUps} onChange={(v) => void toggle('followUps')(v)} />
        <SwitchRow testID="toggle-weekly" icon="chart" label={t('reminders.weekly')} detail={t('reminders.weeklyDetail')} value={reminders.weekly} onChange={(v) => void toggle('weekly')(v)} />
        {followUps ? <GroupBody><TimeField testID="followup-time" label={t('reminders.time')} minute={followUpMinute({ settings: reminders, recent })} onChange={(minute) => update({ followUpAt: clampFollowUp(minute) })} /></GroupBody> : null}
      </Group>
      {rechecks > 0 ? (
        <>
          <SectionLabel>{t('reminder.channel')}</SectionLabel>
          <Group>
            <Row testID="cancel-rechecks" icon="timer" label={tn('reminders.pending', rechecks)} value={t('common.cancel')} chevron={false} onPress={() => void cancelAllRechecks().then(() => setRechecks(0))} />
          </Group>
        </>
      ) : null}
    </Screen>
  );
}
