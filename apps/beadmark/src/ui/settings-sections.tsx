import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords, saveSettings } from '../data/repository';
import { MAX_LEAD_DAYS, MAX_WINDOW_DAYS, makeSettings, parseDays, plural } from '../domain';
import { pickBackup, restoreBackup, shareBackup, shareTicketsCSV } from '../services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../services/reminders';
import { useRecords } from '../state/AppState';
import { LINKS } from '../links';
import { Body, Button, SectionLabel } from './components';
import { hapticSuccess } from './haptics';
import { Field } from './inputs';
import { fonts, MIN_TARGET, space, useBeadTheme } from './theme';
import type { RunTask } from './useTask';

interface SectionProps { busy: boolean; run: RunTask }

function confirm(title: string, text: string, action: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => Alert.alert(
    title, text,
    [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}

export function ContinuitySection({ busy, run }: SectionProps) {
  const { data, refresh } = useRecords();
  const [windowText, setWindowText] = useState(String(data.settings.windowDays));
  const [leadText, setLeadText] = useState(String(data.settings.leadDays));
  useEffect(() => {
    setWindowText(String(data.settings.windowDays));
    setLeadText(String(data.settings.leadDays));
  }, [data.settings]);

  const save = () => void run(async () => {
    const next = makeSettings({
      windowDays: parseDays(windowText, 'Continuity window', 1, MAX_WINDOW_DAYS),
      leadDays: parseDays(leadText, 'Reminder lead time', 0, MAX_LEAD_DAYS),
    });
    await saveSettings(next);
    hapticSuccess();
    await refresh();
    return `Saved. The board now uses a ${next.windowDays}-day window and flags DUE SOON ${next.leadDays} days ahead.`;
  });

  return (
    <>
      <SectionLabel>Continuity</SectionLabel>
      <Field label="Continuity window (days)" value={windowText} onChangeText={setWindowText} keyboardType="number-pad" maxLength={4}
        help="Editable — set this to your code or company procedure. 180 is only a starting value. Rejected welds still count as process use." />
      <Field label="Reminder lead time (days)" value={leadText} onChangeText={setLeadText} keyboardType="number-pad" maxLength={3}
        help="A process shows DUE SOON this many days before its window ends, and reminders fire then." />
      <Button label="Save continuity settings" onPress={save} disabled={busy} />
    </>
  );
}

export function ReminderSection({ busy, run }: SectionProps) {
  const { p } = useBeadTheme();
  const { data, board } = useRecords();
  const [on, setOn] = useState(false);
  useEffect(() => { remindersEnabled().then(setOn).catch(() => setOn(false)); }, []);

  const toggle = (next: boolean) => void run(async () => {
    if (!next) { await disableReminders(); setOn(false); return 'Reminders are off.'; }
    const ok = await enableReminders(board, data.settings);
    setOn(ok);
    return ok
      ? `You will be reminded ${data.settings.leadDays} days before a window ends and on its last day.`
      : 'Notifications are turned off for BeadMark in system settings. The app works the same without them.';
  });

  return (
    <>
      <SectionLabel>Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.rowText, { color: p.ink }]}>Continuity lapse reminders</Text>
        <Switch accessibilityLabel="Continuity lapse reminders" value={on} onValueChange={toggle} disabled={busy}
          trackColor={{ true: p.accent, false: p.rule }} />
      </View>
      <Body muted>Local notifications only. Permission is asked when you turn this on.</Body>
      <SectionLabel>Lists</SectionLabel>
      <Button kind="quiet" label="Edit defect types" onPress={() => router.push('/defect-types')} />
    </>
  );
}

export function RecordsSection({ busy, run }: SectionProps) {
  const { refresh } = useRecords();

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const ok = await confirm(
      'Replace all records?',
      `This backup has ${plural(backup.welders.length, 'welder', 'welders')}, ${plural(backup.projects.length, 'project', 'projects')} and ${plural(backup.tickets.length, 'ticket', 'tickets')}. Everything currently in BeadMark will be replaced. This cannot be undone.`,
      'Replace',
    );
    if (!ok) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    const first = await confirm('Delete all data?', 'Every welder, qualification, project and ticket on this device will be removed, and settings go back to their defaults. Files you exported elsewhere are not affected.', 'Continue');
    if (!first) return null;
    const second = await confirm('Delete everything now?', 'This is the last step. All BeadMark records on this device will be permanently deleted. This cannot be undone.', 'Delete everything');
    if (!second) return 'Nothing was deleted.';
    await deleteAllRecords();
    await disableReminders();
    await refresh();
    return 'All data was deleted from this device.';
  });

  return (
    <>
      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <Button kind="quiet" label="Export CSV" hint="Saves all tickets as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareTicketsCSV(), 'ticket', 'tickets')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all data" disabled={busy} onPress={deleteAll} />
    </>
  );
}

export function AboutSection() {
  const { p } = useBeadTheme();
  return (
    <>
      <SectionLabel>About</SectionLabel>
      <Body muted>
        BeadMark is a personal record keeper for weld visual inspection tickets. Continuity is simple date arithmetic on the
        tickets and the window you set. It does not apply any code or standard, does not decide whether a weld or a welder
        qualifies, and is not a certification record. Follow your own procedure and your inspection authority.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  rowText: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
