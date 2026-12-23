import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { backupAgeText, plural, restoreMessage, restorePreview } from '../src/domain';
import { lastBackupStamp, pickBackup, restoreBackup, shareBackup, shareLedgerCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { errorText, usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { confirmDestructive } from '../src/ui/prompts';
import { MIN_TARGET, space, useChartTheme } from '../src/ui/theme';

export default function Settings() {
  const { p } = useChartTheme();
  const pro = usePro();
  const { records, refresh, today } = useRecords();
  const [reminders, setReminders] = useState(false);
  const [lastBackup, setLastBackup] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { remindersEnabled().then(setReminders).catch(() => setReminders(false)); }, []);
  useEffect(() => { lastBackupStamp().then(setLastBackup).catch(() => setLastBackup(null)); }, []);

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
      setMessage({ text: errorText(e, 'Something went wrong.'), tone: 'error' });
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
        ? 'You will be reminded a week before service dates and 30 days before expiry dates.'
        : 'Notifications are turned off for HullLedger in system settings.';
    });
  };

  const restore = () => {
    if (needPro()) return;
    void run(async () => {
      const backup = await pickBackup();
      if (!backup) return null;
      const ok = await confirmDestructive(
        'Replace all records?',
        restoreMessage(backup, restorePreview(backup, records, today)),
        'Replace',
      );
      if (!ok) return 'Restore cancelled. Nothing was changed.';
      await restoreBackup(backup);
      await refresh();
      return 'Backup restored.';
    });
  };

  const deleteAll = () => {
    void run(async () => {
      const ok = await confirmDestructive(
        'Delete all records?',
        'Every vessel, service item, log entry, meter reading, equipment date and launch-prep line on this device will be removed. Files you exported or backed up elsewhere are not affected. This cannot be undone.',
        'Delete everything',
      );
      if (!ok) return null;
      await deleteAllRecords();
      await refresh();
      return 'All records were deleted from this device.';
    });
  };

  const proSuffix = pro.isPro ? '' : ' (Pro)';

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel icon="pro">Plan</SectionLabel>
      <Body>{pro.isPro ? 'HullLedger Pro is active on this device.' : 'Free plan: one vessel.'}</Body>
      {!pro.isPro ? <Button icon="pro" label="See Pro" accessibilityLabel="See HullLedger Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" icon="restore" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

      <SectionLabel icon="bell">Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Icon name="bell" size={20} color={p.accent} weight="semibold" />
        <Text style={[styles.rowText, { color: p.ink }]}>{`Service and expiry reminders${proSuffix}`}</Text>
        <Switch
          accessibilityLabel="Service and expiry reminders"
          value={reminders && pro.isPro}
          onValueChange={toggleReminders}
          disabled={busy}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      <Body muted>
        Dates only. Engine-hour limits update when you log hours.
      </Body>

      <SectionLabel icon="offline">Your records</SectionLabel>
      <Body muted>Your records stay on this device and are not included in anonymous usage statistics used to count monthly active installs. Statistics are on until you turn them off in the About section.</Body>
      <View style={styles.stamp} accessible accessibilityLabel={backupAgeText(lastBackup, today)}>
        <Icon name="backup" size={16} color={p.muted} />
        <Text style={[styles.stampText, { color: p.muted }]}>{backupAgeText(lastBackup, today)}</Text>
      </View>
      <Button kind="quiet" icon="exportTable" label={`Export CSV${proSuffix}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${plural(await shareLedgerCSV(), 'row')}.`); }} />
      <Button kind="quiet" icon="backup" label={`Save backup${proSuffix}`} accessibilityLabel={`Save a backup${proSuffix}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); setLastBackup(await lastBackupStamp()); return null; }); }} />
      <Button kind="quiet" icon="history" label={`Restore backup${proSuffix}`} accessibilityLabel={`Restore from backup${proSuffix}`} disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>
        HullLedger is a record keeper, not a safety, inspection or compliance tool, and never says a boat or its
        equipment is safe or approved. Intervals and dates come only from you — follow your manual, mechanic,
        equipment labels and local boating authority.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.paper }} />
      <Button kind="quiet" icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? '—'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m, marginBottom: space.s,
  },
  rowText: { flex: 1, fontSize: 17 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.s },
  stampText: { fontSize: 14, lineHeight: 19, flexShrink: 1 },
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
