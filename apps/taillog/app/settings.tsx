import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareItemsCSV, shareLogCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { ToggleRow } from '../src/ui/controls';
import { space, useTailTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => Alert.alert(
    title, message,
    [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}

export default function Settings() {
  const { p } = useTailTheme();
  const { refresh } = useRecords();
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

  const toggleReminders = (on: boolean) => {
    void run(async () => {
      if (!on) { await disableReminders(); setReminders(false); return 'Reminders are off.'; }
      const ok = await enableReminders();
      setReminders(ok);
      return ok
        ? 'You will get a notification on the day a calendar-based item becomes due soon.'
        : 'Notifications are turned off for TailLog in system settings. Everything else still works.';
    });
  };

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const ok = await confirm(
      'Replace all records?',
      `This backup has ${plural(backup.aircraft.length, 'aircraft', 'aircraft')}, ${plural(backup.items.length, 'item', 'items')} and ${plural(backup.entries.length, 'logbook entry', 'logbook entries')}. Everything currently in TailLog will be replaced. This cannot be undone.`,
      'Replace',
    );
    if (!ok) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    const first = await confirm(
      'Delete all records?',
      'Every aircraft, item, logbook entry and tach reading on this device will be removed. Files you exported or backed up elsewhere are not affected.',
      'Continue',
    );
    if (!first) return null;
    const second = await confirm('Really delete everything?', 'This is the last step. It cannot be undone.', 'Delete everything');
    if (!second) return 'Nothing was deleted.';
    await deleteAllRecords();
    await refresh();
    return 'All records were deleted from this device.';
  });

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Reminders</SectionLabel>
      <ToggleRow
        label="Due-soon reminders"
        value={reminders}
        onChange={toggleReminders}
        disabled={busy}
        help="A local notification on the day a calendar-based item enters DUE SOON. Hours-based items cannot be dated ahead, so they never notify. TailLog asks for permission only when you turn this on."
      />

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <Button kind="quiet" label="Export log CSV" hint="Saves the maintenance log as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareLogCSV(), 'entry', 'entries')}.`)} />
      <Button kind="quiet" label="Export items CSV" hint="Saves items and due dates as a CSV file" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareItemsCSV(), 'item', 'items')}.`)} />
      <Button kind="quiet" label="Save a backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        TailLog is a personal record keeper for aircraft owners. Every interval, date and tach reading comes from what you
        enter. It does not read your aircraft, connect to any authority or mechanic, or tell you whether anything is
        legal to fly. It is not your official logbook. Always follow your mechanic and the rules that apply to you.
      </Body>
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
