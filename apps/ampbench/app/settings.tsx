import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { pickBackup, restoreBackup, shareAllCSV, shareBackup } from '../src/services/files';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, space, useBenchTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const confirm = (title: string, message: string, action: string): Promise<boolean> => new Promise((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

export default function Settings() {
  const { p } = useBenchTheme();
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
      'Replace all records?',
      `This backup has ${plural(backup.sheets.length, 'job sheet', 'job sheets')} and ${plural(backup.calculations.length, 'saved calculation', 'saved calculations')}. Everything currently in AmpBench will be replaced. This cannot be undone.`,
      'Replace',
    );
    if (!ok) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    const first = await confirm('Delete all records?', 'Every job sheet and saved calculation on this device will be removed. Files you shared or backed up elsewhere are not affected.', 'Continue');
    if (!first) return null;
    const second = await confirm('Delete everything for good?', 'This cannot be undone. There is no copy to recover from unless you saved a backup.', 'Delete everything');
    if (!second) return 'Nothing was deleted.';
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Records stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <Button kind="quiet" label="Export CSV" hint="Saves all calculations as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareAllCSV(), 'calculation', 'calculations')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        AmpBench does arithmetic on the values you enter, using published physics and geometry, and shows the working so you can check it.
        It is not a code reference and does not tell you whether a circuit is acceptable. Check results against the rules that apply to your job.
      </Body>
      <Body muted>
        There is no ampacity, conduit fill or box fill calculator, because those depend on licensed code tables. The K constants are values you can edit.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? '—'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
