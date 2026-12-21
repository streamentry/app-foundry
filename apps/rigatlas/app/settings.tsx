import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords, getPreference } from '../src/data/repository';
import { pickBackup, restoreBackup, shareBackup, shareServiceCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { restorePreview } from '../src/domain/restore';
import { backupAgeText, LAST_BACKUP_KEY } from '../src/domain/backup-age';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useAtlasTheme } from '../src/ui/theme';

export default function Settings() {
  const { p } = useAtlasTheme();
  const pro = usePro();
  const { refresh, today, rigs, components, entries, readings, checklist } = useRecords();
  const [reminders, setReminders] = useState(false);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { remindersEnabled().then(setReminders).catch(() => setReminders(false)); }, []);
  useEffect(() => { getPreference(LAST_BACKUP_KEY).then(setLastBackup).catch(() => setLastBackup(null)); }, []);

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
        restorePreview(backup, { rigs, components, entries, readings, checklist }, today),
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
      {!pro.isPro ? <Button icon="pro" label="See Pro" accessibilityLabel="See RigAtlas Pro" onPress={() => router.push('/pro')} /> : null}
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
      <Body muted>Reminders cover date intervals only. Mileage and hours show on the atlas page.</Body>

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <Button kind="quiet" icon="exportTable" label={`Export CSV${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${await shareServiceCSV()} services.`); }} />
      <Button kind="quiet" icon="backup" label={`Backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel="Save a backup" disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { setLastBackup(await shareBackup()); return null; }); }} />
      {pro.isPro ? <Body muted>{backupAgeText(lastBackup, today)}</Body> : null}
      <Button kind="quiet" icon="history" label={`Restore backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel="Restore from backup" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>A record keeper. Intervals are yours; it does not certify a rig as roadworthy or safe. Follow your manuals and a qualified technician.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.paper }} />
      <Button kind="quiet" icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  rowText: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  version: { fontFamily: fonts.mono, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
