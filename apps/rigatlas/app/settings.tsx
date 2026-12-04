import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { deleteAllRecords } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareServiceCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { describeBackup } from '../src/domain/records';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useAtlasTheme } from '../src/ui/theme';

export default function Settings() {
  const { p } = useAtlasTheme();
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
      return ok ? 'You will be reminded a week before and on each date-based due date.' : 'Notifications are turned off for RigAtlas in system settings.';
    });
  };

  const restore = () => {
    if (needPro()) return;
    void run(async () => {
      const backup = await pickBackup();
      if (!backup) return null;
      const confirmed = await new Promise<boolean>((resolve) => Alert.alert(
        'Replace all records?',
        `This backup has ${describeBackup(backup)}. Everything currently in RigAtlas will be replaced. This cannot be undone.`,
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
      'Every rig, component, service log, meter reading and checklist on this device will be removed. Files you exported or backed up elsewhere are not affected. This cannot be undone.',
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
      <Body>{pro.isPro ? 'RigAtlas Pro is active on this device.' : 'Free plan: one rig, unlimited components and logs.'}</Body>
      {!pro.isPro ? <Button label="See RigAtlas Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

      <SectionLabel>Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.rowText, { color: p.ink }]}>Due-date reminders{pro.isPro ? '' : ' (Pro)'}</Text>
        <Switch
          accessibilityLabel="Due-date reminders"
          value={reminders && pro.isPro}
          onValueChange={toggleReminders}
          disabled={busy}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      <Body muted>Reminders follow date intervals. Mileage and hour intervals can't be predicted, so they show on the atlas page when you update a meter.</Body>

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Everything stays on this device. Nothing is uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label={`Export CSV${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${await shareServiceCSV()} services.`); }} />
      <Button kind="quiet" label={`Save a backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); return null; }); }} />
      <Button kind="quiet" label={`Restore from backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        RigAtlas is a record keeper. Every interval is one you set; it does not supply manufacturer schedules, read
        manuals, or certify that a rig is roadworthy or safe. Follow your RV, chassis and equipment manuals and a
        qualified technician.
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
  version: { fontFamily: fonts.mono, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
