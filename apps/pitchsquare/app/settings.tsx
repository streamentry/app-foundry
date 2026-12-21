import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllData } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareCSV } from '../src/services/files';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { SettingsDefaults } from '../src/ui/SettingsDefaults';
import { space, usePitchTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => Alert.alert(
    title, message,
    [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}

export default function Settings() {
  const { p } = usePitchTheme();
  const { refresh } = useRecords();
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
    const ok = await confirm(
      'Replace everything?',
      `This backup has ${plural(backup.jobs.length, 'job', 'jobs')}, ${plural(backup.planes.length, 'plane', 'planes')}, ${plural(backup.lines.length, 'estimate line', 'estimate lines')} and ${plural(backup.priceItems.length, 'price item', 'price items')}. All jobs, prices and defaults currently in PitchSquare will be replaced. This cannot be undone.`,
      'Replace',
    );
    if (!ok) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    const first = await confirm(
      'Delete all data?',
      'Every job, plane, estimate line, price item and default on this device will be removed. Files you exported or backed up elsewhere are not affected.',
      'Continue',
    );
    if (!first) return null;
    const second = await confirm('Really delete everything?', 'This cannot be undone. Save a backup first if you may need your data.', 'Delete everything');
    if (!second) return 'Nothing was deleted.';
    await deleteAllData();
    await refresh();
    return 'All data was deleted from this device.';
  });

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <SettingsDefaults />

      <SectionLabel>Your data</SectionLabel>
      <Body muted>Your jobs and prices stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <Button kind="quiet" label="Export jobs (CSV)" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareCSV(), 'job', 'jobs')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all data" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        PitchSquare does arithmetic on the lengths, pitches, waste, quantities and prices you enter. It measures nothing itself, does not
        use aerial imagery or augmented reality, and ships no supplier prices. Check the numbers against your own measurements before you
        quote. An estimate made here is not an invoice and not a building-code, safety or legal document.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? '—'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
