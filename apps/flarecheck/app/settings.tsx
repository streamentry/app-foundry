import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareInspectionsCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useFlareTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Settings() {
  const { p } = useFlareTheme();
  const { sites, inspections, refresh } = useRecords();
  const [reminders, setReminders] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { remindersEnabled().then(setReminders).catch(() => setReminders(false)); }, []);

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

  const toggleReminders = (on: boolean) => void run(async () => {
    if (!on) { await disableReminders(); setReminders(false); return 'Reminders are off.'; }
    const ok = await enableReminders(sites, inspections);
    setReminders(ok);
    return ok
      ? 'You will be reminded 14 days before a site is due and on the due date, at 9:00.'
      : 'Notifications are turned off for FlareCheck in system settings. The app works the same without reminders.';
  });

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const confirmed = await new Promise<boolean>((resolve) => Alert.alert(
      'Replace all records?',
      `This backup has ${plural(backup.sites.length, 'site', 'sites')}, ${plural(backup.inspections.length, 'inspection', 'inspections')} and ${plural(backup.deficiencies.length, 'deficiency', 'deficiencies')}. Everything currently in FlareCheck will be replaced. This cannot be undone.`,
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
    'Every site, inspection and deficiency on this device will be removed. Files you exported or backed up elsewhere are not affected.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Continue', style: 'destructive', onPress: () => Alert.alert(
          'Delete everything, for certain?',
          'This cannot be undone. The starter checklist will be restored and every other record is gone.',
          [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete everything', style: 'destructive', onPress: wipe }],
        ),
      },
    ],
  );

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Checklists</SectionLabel>
      <Button kind="quiet" label="Edit checklists" onPress={() => router.push('/checklists')} />

      <SectionLabel>Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.rowText, { color: p.ink }]}>Remind me when a site's next inspection is coming due</Text>
        <Switch
          accessibilityLabel="Remind me when a site's next inspection is coming due"
          value={reminders}
          onValueChange={toggleReminders}
          disabled={busy}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      <Body muted>Local notifications on this phone, based on each site's interval. The permission is asked for only when you turn this on.</Body>

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device. They are not uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label="Export inspections (CSV)" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareInspectionsCSV(), 'finished inspection', 'finished inspections')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        FlareCheck is a personal record keeper for inspection walks. Every finding is what you enter, and the app only stores it and counts it. It does not judge whether a building meets any code or standard, and it is not a certification or a legal record. Your checklists and intervals are your own.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '-'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m, marginBottom: space.s },
  rowText: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
