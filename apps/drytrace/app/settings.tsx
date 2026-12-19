import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareEquipmentCSV, shareReadingsCSV } from '../src/services/files';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { ReminderRow } from '../src/ui/ReminderRow';
import { fonts, space, useDryTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Settings() {
  const { p } = useDryTheme();
  const { refresh, jobs } = useRecords();
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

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

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const confirmed = await new Promise<boolean>((resolve) => Alert.alert(
      'Replace all records?',
      `This backup has ${plural(backup.jobs.length, 'job', 'jobs')}, ${plural(backup.points.length, 'moisture point', 'moisture points')} and ${plural(backup.readings.length, 'reading', 'readings')}. Everything currently in DryTrace will be replaced. This cannot be undone.`,
      [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Replace', style: 'destructive', onPress: () => resolve(true) }],
      { cancelable: true, onDismiss: () => resolve(false) },
    ));
    if (!confirmed) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const wipe = () => void run(async () => {
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  const deleteAll = () => Alert.alert(
    'Delete all records?',
    'Every job, room, moisture point, reading and equipment record on this device will be removed. Files you exported or backed up elsewhere are not affected.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue', style: 'destructive', onPress: () => Alert.alert(
          'Really delete everything?',
          'This is the last step. The drying logs for all jobs will be gone from this device and cannot be recovered unless you saved a backup.',
          [{ text: 'Keep my records', style: 'cancel' }, { text: 'Delete everything', style: 'destructive', onPress: wipe }],
        ),
      },
    ],
  );

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Reminders</SectionLabel>
      <Body muted>One local notification a day at the time you choose, only while a job is active. It never leaves your phone.</Body>
      <ReminderRow hasActiveJob={jobs.some((j) => j.closedOn === null)} onMessage={(text, tone) => setMessage({ text, tone })} />

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device. They are not uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label="Export drying CSV" hint="Saves the drying log for all jobs as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareReadingsCSV(), 'reading', 'readings')}.`)} />
      <Button kind="quiet" label="Export equipment CSV" hint="Saves the equipment log for all jobs as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareEquipmentCSV(), 'unit', 'units')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        DryTrace is a personal record keeper for water-damage drying. Every reading, dry goal and date is what you type
        from your own meter and your own reference readings. It does not measure moisture, set drying goals or judge a
        structure, and it is not an inspection, standards or insurance document.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
