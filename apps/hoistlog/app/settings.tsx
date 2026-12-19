import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import {
  pickBackup, restoreBackup, shareBackup, shareFindings, shareTaskStatus, shareVisitLog,
} from '../src/services/files';
import { disableSummary, enableSummary, summaryEnabled } from '../src/services/reminders';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { ToggleRow } from '../src/ui/controls';
import { space, useHoistTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => Alert.alert(
    title, message,
    [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}

export default function Settings() {
  const { p } = useHoistTheme();
  const { refresh } = useRecords();
  const [summary, setSummary] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { summaryEnabled().then(setSummary).catch(() => setSummary(false)); }, []);

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const toggleSummary = (on: boolean) => void run(async () => {
    if (!on) { await disableSummary(); setSummary(false); return 'Monthly summary is off.'; }
    const ok = await enableSummary();
    setSummary(ok);
    return ok
      ? 'You will get a summary on the 1st of each month at 9:00, counted from your records when you last opened the app.'
      : 'Notifications are turned off for HoistLog in system settings. The app works the same without them.';
  });

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const text = `This backup has ${plural(backup.buildings.length, 'building', 'buildings')}, ${plural(backup.units.length, 'unit', 'units')}, ${plural(backup.tasks.length, 'task', 'tasks')}, ${plural(backup.visits.length, 'visit', 'visits')} and ${plural(backup.findings.length, 'finding', 'findings')}. Everything currently in HoistLog will be replaced. This cannot be undone.`;
    if (!(await confirm('Replace all records?', text, 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => {
    Alert.alert(
      'Delete all records?',
      'Every building, unit, task, visit and finding on this device will be removed, and the task templates return to the starter list. Files you exported or backed up elsewhere are not affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue', style: 'destructive', onPress: () => Alert.alert(
            'Really delete everything?',
            'This cannot be undone. Save a backup first if you may need these records again.',
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Delete everything', style: 'destructive', onPress: () => void run(async () => {
                  await deleteAllRecords();
                  await refresh();
                  return 'All records were deleted from this device.';
                }),
              },
            ],
          ),
        },
      ],
    );
  };

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Task templates</SectionLabel>
      <Body muted>Your list of task names and intervals, used when you add tasks to a unit.</Body>
      <Button kind="quiet" label="Edit task templates" onPress={() => router.push('/templates')} />

      <SectionLabel>Reminder</SectionLabel>
      <ToggleRow
        label="Monthly summary on the 1st"
        value={summary}
        onChange={toggleSummary}
        disabled={busy}
        help="A local notification. Permission is asked only when you turn this on."
      />

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device. They are not uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label="Export visits CSV" hint="Saves the visit log as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareVisitLog(), 'visit', 'visits')}.`)} />
      <Button kind="quiet" label="Export tasks CSV" hint="Saves task status as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareTaskStatus(), 'task', 'tasks')}.`)} />
      <Button kind="quiet" label="Export findings (CSV)" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareFindings(), 'finding', 'findings')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        HoistLog is a personal record of the routes, tasks, visits and findings you enter. Intervals, task names and
        priorities are yours; the app only does date arithmetic. It is not an inspection, code-compliance or safety tool
        and does not replace your maintenance control program, your jurisdiction's rules or your employer's procedures.
      </Body>
      <Body muted>Access notes are plain text. Avoid storing door or lockbox codes in them.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
