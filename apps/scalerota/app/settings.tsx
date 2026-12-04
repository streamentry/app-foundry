import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { deleteAllRecords } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareCareCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useScaleTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export default function Settings() {
  const { p } = useScaleTheme();
  const pro = usePro();
  const { refresh } = useRecords();
  const [reminders, setReminders] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { remindersEnabled().then(setReminders).catch(() => setReminders(false)); }, []);

  const needPro = (): boolean => {
    if (pro.isPro) return false;
    router.push('/pro');
    return true;
  };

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
    if (on && needPro()) return;
    void run(async () => {
      if (!on) { await disableReminders(); setReminders(false); return 'Reminders are off.'; }
      const ok = await enableReminders(pro.isPro);
      setReminders(ok);
      return ok
        ? 'You will get a reminder on each feeding day, for animals with an interval set.'
        : 'Notifications are turned off for ScaleRota in system settings.';
    });
  };

  const restore = () => {
    if (needPro()) return;
    void run(async () => {
      const backup = await pickBackup();
      if (!backup) return null;
      const confirmed = await new Promise<boolean>((resolve) => Alert.alert(
        'Replace all records?',
        `This backup has ${plural(backup.animals.length, 'animal', 'animals')} and ${plural(backup.events.length, 'log entry', 'log entries')}. Everything currently in ScaleRota will be replaced. This cannot be undone.`,
        [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Replace', style: 'destructive', onPress: () => resolve(true) }],
        { cancelable: true, onDismiss: () => resolve(false) },
      ));
      if (!confirmed) return 'Restore cancelled. Nothing was changed.';
      await restoreBackup(backup);
      await refresh();
      return 'Backup restored.';
    });
  };

  const deleteAll = () => {
    Alert.alert(
      'Delete all records?',
      'Every animal and log entry on this device will be removed. Files you exported or backed up elsewhere are not affected. This cannot be undone.',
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
    );
  };

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Plan</SectionLabel>
      <Body>{pro.isPro ? 'ScaleRota Pro is active on this device.' : 'Free plan: one animal, unlimited logs.'}</Body>
      {!pro.isPro ? <Button label="See ScaleRota Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

      <SectionLabel>Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.rowText, { color: p.ink }]}>Feeding-day reminders{pro.isPro ? '' : ' (Pro)'}</Text>
        <Switch
          accessibilityLabel="Feeding-day reminders"
          value={reminders && pro.isPro}
          onValueChange={toggleReminders}
          disabled={busy}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      <Body muted>Reminders use the interval you set on each animal. ScaleRota does not suggest schedules.</Body>

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Everything stays on this device. Nothing is uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label={`Export CSV${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${plural(await shareCareCSV(), 'log entry', 'log entries')}.`); }} />
      <Button kind="quiet" label={`Save a backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); return null; }); }} />
      <Button kind="quiet" label={`Restore from backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        ScaleRota is a record keeper. It does not give veterinary, health or husbandry advice, and it does not
        interpret refusals, sheds or weight changes. If you&apos;re worried about your animal, contact a reptile veterinarian.
      </Body>
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  rowText: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
