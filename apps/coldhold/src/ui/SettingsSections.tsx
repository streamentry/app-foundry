import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllData } from '../data/repository.ts';
import { plural } from '../domain/text.ts';
import { TEMP_SCALES, type TempScale } from '../domain/temperature.ts';
import { LINKS } from '../links.ts';
import { pickBackup, restoreBackup, shareBackup, shareReadingsCSV } from '../services/files.ts';
import { cancelAllRechecks, pendingRecheckCount } from '../services/reminders.ts';
import { useHold } from '../state/AppState';
import { Body, Button, SectionLabel } from './components';
import { Choice, Field } from './forms';
import { hapticSuccess } from './haptics.ts';
import { fonts, space, useHoldTheme } from './theme.ts';
import type { Run } from './useRunner.ts';

const SCALE_LABELS: Readonly<Record<TempScale, string>> = { C: 'Celsius (°C)', F: 'Fahrenheit (°F)' };

export function DisplaySection({ run }: { run: Run }) {
  const { scale, setScale, initials, setInitials } = useHold();
  const [draft, setDraft] = useState(initials);
  return (
    <>
      <SectionLabel>Display and staff</SectionLabel>
      <Choice label="Show temperatures in" options={TEMP_SCALES} value={scale} onChange={(s) => void setScale(s)} labels={SCALE_LABELS}
        help="Readings are stored to 0.1 °C. Fahrenheit is converted for display and entry, rounded to the nearest 0.1 °F." />
      <Field label="Your initials" value={draft} onChangeText={setDraft} maxLength={4} autoCapitalize="characters" autoCorrect={false}
        help="Remembered on this device and added to every reading and task tick." />
      <Button kind="quiet" label="Save initials" disabled={draft.trim() === '' || draft.trim().toUpperCase() === initials}
        onPress={() => void run(async () => { await setInitials(draft); hapticSuccess(); return 'Initials saved.'; })} />
      <Button kind="quiet" label="Corrective actions" onPress={() => router.push('/actions')} hint="Edit the list of actions offered for out-of-range readings" />
    </>
  );
}

export function RemindersSection({ run, busy }: { run: Run; busy: boolean }) {
  const [pending, setPending] = useState(0);
  useEffect(() => { void pendingRecheckCount().then(setPending); }, []);
  return (
    <>
      <SectionLabel>Recheck reminders</SectionLabel>
      <Body muted>
        After an out-of-range reading you can set a local reminder to recheck in 30 minutes. It is a notification on this
        device only. If notifications are off, ColdHold still works.
      </Body>
      <Body>{plural(pending, 'recheck reminder')} pending.</Body>
      <Button kind="quiet" label="Cancel pending reminders" disabled={busy || pending === 0}
        onPress={() => void run(async () => { await cancelAllRechecks(); setPending(0); return 'Pending recheck reminders cancelled.'; })} />
    </>
  );
}

const confirmReplace = (text: string): Promise<boolean> => new Promise((resolve) => Alert.alert(
  'Replace all records?', text,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Replace', style: 'destructive', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));

export function RecordsSection({ run, busy }: { run: Run; busy: boolean }) {
  const { refresh } = useHold();
  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const ok = await confirmReplace(
      `This backup has ${plural(backup.units.length, 'unit')}, ${plural(backup.readings.length, 'reading')} and ${plural(backup.items.length, 'task')}. Everything currently in ColdHold will be replaced. This cannot be undone.`,
    );
    if (!ok) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });
  const wipe = () => void run(async () => { await deleteAllData(); await cancelAllRechecks(); await refresh(); return 'All records were deleted from this device.'; });
  const deleteAll = () => Alert.alert(
    'Delete all records?',
    'Every unit, reading, task, tick and your initials on this device will be removed. Files you exported or backed up elsewhere are not affected.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue', style: 'destructive', onPress: () => Alert.alert(
          'Really delete everything?',
          'This is the last step. The log cannot be recovered afterwards unless you saved a backup.',
          [{ text: 'Keep my records', style: 'cancel' }, { text: 'Delete everything', style: 'destructive', onPress: wipe }],
        ),
      },
    ],
  );
  return (
    <>
      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device. They are not uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label="Export CSV" hint="Saves all readings as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareReadingsCSV(null), 'reading')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />
    </>
  );
}

export function AboutSection() {
  const { p } = useHoldTheme();
  return (
    <>
      <SectionLabel>About</SectionLabel>
      <Body muted>
        ColdHold is a personal log of the temperatures and actions you enter. The limits are the ones you set, and the
        starting values it suggests are common references only: confirm them with your local food code. It reads no
        sensors, does not tell you what is safe, and is not a food-safety, HACCP or inspection record.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
