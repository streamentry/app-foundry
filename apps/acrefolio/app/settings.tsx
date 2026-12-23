import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { describeBackup } from '../src/domain/property';
import { pickBackup, restoreBackup, shareBackup, shareServiceCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { MIN_TARGET, space, useAcreTheme } from '../src/ui/theme';

export default function Settings() {
  const { p } = useAcreTheme();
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
      return ok ? 'You will be reminded a week before and on each due date.' : 'Notifications are turned off for Acrefolio in system settings.';
    });
  };

  const restore = () => {
    if (needPro()) return;
    void run(async () => {
      const backup = await pickBackup();
      if (!backup) return null;
      const choice = await new Promise<'cancel' | 'backup' | 'replace'>((resolve) => Alert.alert(
        'Replace all records?',
        `${describeBackup(backup)}. Everything currently in Acrefolio will be replaced. This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel', onPress: () => resolve('cancel') },
          { text: 'Back up first', onPress: () => resolve('backup') },
          { text: 'Replace', style: 'destructive', onPress: () => resolve('replace') },
        ],
        { cancelable: true, onDismiss: () => resolve('cancel') },
      ));
      if (choice === 'cancel') return 'Restore cancelled. Nothing was changed.';
      if (choice === 'backup') {
        await shareBackup();
        return 'Nothing was replaced. Restore again once your backup is saved.';
      }
      await restoreBackup(backup);
      await refresh();
      return 'Backup restored.';
    });
  };

  const deleteAll = () => {
    Alert.alert(
      'Delete all records?',
      'Every system and service entry on this device will be removed. Files you exported or backed up elsewhere are not affected. This cannot be undone.',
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
      <Body>{pro.isPro ? 'Acrefolio Pro is active on this device.' : 'Free plan: one system, unlimited service history.'}</Body>
      {!pro.isPro ? <Button icon="pro" label="See Pro" accessibilityLabel="See Acrefolio Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" icon="restore" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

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

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device. Sharing a file is separate. The switch below controls anonymous usage statistics used to count monthly active installs; records are not included.</Body>
      <Button kind="quiet" icon="exportTable" label={`Export CSV${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${await shareServiceCSV()} services.`); }} />
      <Button kind="quiet" icon="backup" label={`Backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel="Save a backup" disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); return null; }); }} />
      <Button kind="quiet" icon="history" label={`Restore backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>A record keeper, not advice on water safety, health or code. Follow your contractor and local authority.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.paper }} />
      <Button kind="quiet" icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  rowText: { flex: 1, fontSize: 17 },
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
