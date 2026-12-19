import { useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { TEMP_UNITS, UNIT_LABEL, type TempUnit } from '../src/domain/units';
import { pickBackup, restoreBackup, shareBackup, shareReadingsCSV } from '../src/services/files';
import { LINKS } from '../src/links';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { Choice } from '../src/ui/fields';
import { hapticSuccess } from '../src/ui/haptics';
import { fonts, space, useCoilTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Settings() {
  const { p } = useCoilTheme();
  const { refresh, unit, setUnit } = useRecords();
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

  const changeUnit = (next: TempUnit) => {
    void run(async () => { await setUnit(next); return null; });
  };

  const restore = () => {
    void run(async () => {
      const backup = await pickBackup();
      if (!backup) return null;
      const confirmed = await new Promise<boolean>((resolve) => Alert.alert(
        'Replace all records?',
        `This backup has ${plural(backup.equipment.length, 'unit', 'units')} and ${plural(backup.visits.length, 'visit', 'visits')}. Everything currently in CoilNote will be replaced. This cannot be undone.`,
        [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Replace', style: 'destructive', onPress: () => resolve(true) }],
        { cancelable: true, onDismiss: () => resolve(false) },
      ));
      if (!confirmed) return 'Restore cancelled. Nothing was changed.';
      await restoreBackup(backup);
      await refresh();
      hapticSuccess();
      return 'Backup restored.';
    });
  };

  const wipe = () => void run(async () => {
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  const deleteAll = () => {
    Alert.alert(
      'Delete all records?',
      'Every unit and visit on this device will be removed. Files you exported or backed up elsewhere are not affected. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue', style: 'destructive', onPress: () => Alert.alert(
            'Really delete everything?',
            'This is the last step. All units and visits will be permanently deleted from this device.',
            [{ text: 'Keep my records', style: 'cancel' }, { text: 'Delete everything', style: 'destructive', onPress: wipe }],
          ),
        },
      ],
    );
  };

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Units</SectionLabel>
      <Choice label="Temperature" options={TEMP_UNITS} value={unit} onChange={changeUnit} labels={UNIT_LABEL}
        help="Readings are stored in tenths of a degree Fahrenheit. Celsius is converted for display and rounded to 0.1." />

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not uploaded unless you choose where to send a file. Anonymous usage statistics are on until you turn them off in Settings.</Body>
      <Button kind="quiet" label="Export readings (CSV)" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareReadingsCSV(unit), 'visit', 'visits')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        CoilNote records the temperatures you enter and does the subtraction for superheat, subcooling and temperature split,
        showing its working. It has no pressure-temperature data, does not suggest a charge, and does not diagnose a system.
        Targets are the values you enter from the equipment manufacturer. Always follow the manufacturer's instructions and
        your own training.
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
