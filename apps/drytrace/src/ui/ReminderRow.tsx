import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { formatReminderTime, type ReminderTime } from '../domain/reminder';
import { disableReminders, enableReminders, remindersEnabled, reminderTime, setReminderTime } from '../services/reminders';
import { fonts, MIN_TARGET, space, tabular, useDryTheme } from './theme';

/** Daily reminder switch and time. Permission is requested only when the switch is turned on. */
export function ReminderRow({ hasActiveJob, onMessage }: { hasActiveJob: boolean; onMessage: (text: string, tone: 'info' | 'error') => void }) {
  const { p, dark } = useDryTheme();
  const [on, setOn] = useState(false);
  const [time, setTime] = useState<ReminderTime>({ hour: 17, minute: 0 });
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    remindersEnabled().then(setOn).catch(() => setOn(false));
    reminderTime().then(setTime).catch(() => undefined);
  }, []);

  const toggle = async (next: boolean) => {
    setBusy(true);
    try {
      if (!next) {
        await disableReminders();
        setOn(false);
        onMessage('Daily reminder is off.', 'info');
      } else {
        const ok = await enableReminders(hasActiveJob);
        setOn(ok);
        onMessage(ok ? `You will be reminded every day at ${formatReminderTime(time)} while a job is active.` : 'Notifications are turned off for DryTrace in system settings. Readings still work without a reminder.', ok ? 'info' : 'error');
      }
    } catch (e: unknown) {
      onMessage(e instanceof Error ? e.message : 'The reminder could not be changed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const pick = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setPicking(false);
    if (event.type !== 'set' || !picked) return;
    const next = { hour: picked.getHours(), minute: picked.getMinutes() };
    setTime(next);
    setReminderTime(next, hasActiveJob).catch((e: unknown) => onMessage(e instanceof Error ? e.message : 'The time could not be saved.', 'error'));
  };

  const at = new Date();
  at.setHours(time.hour, time.minute, 0, 0);
  return (
    <View>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.text, { color: p.ink }]}>Daily reading reminder</Text>
        <Switch
          accessibilityLabel="Daily reading reminder"
          value={on}
          onValueChange={(v) => void toggle(v)}
          disabled={busy}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      {on ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Reminder time ${formatReminderTime(time)}`}
          accessibilityHint="Opens a time picker"
          onPress={() => setPicking((v) => !v)}
          style={[styles.row, { borderColor: p.rule }]}
        >
          <Text style={[styles.text, { color: p.ink }]}>Reminder time</Text>
          <Text style={[styles.time, tabular, { color: p.accent }]}>{formatReminderTime(time)}</Text>
        </Pressable>
      ) : null}
      {on && picking ? (
        <DateTimePicker value={at} mode="time" display={Platform.OS === 'ios' ? 'spinner' : 'default'} themeVariant={dark ? 'dark' : 'light'}
          accentColor={p.accent} onChange={pick} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  text: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  time: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700' },
});
