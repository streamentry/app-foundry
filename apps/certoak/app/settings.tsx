import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import { restorePreview } from '../src/domain/restore';
import { pickBackup, restoreBackup, shareBackup, shareEvidenceCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useOakTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Settings() {
  const { p } = useOakTheme();
  const pro = usePro();
  const { refresh, certs, cycles, entries } = useRecords();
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
        ? 'You will be reminded 90, 30 and 7 days before each cycle ends, before fee dates, and when pace slips.'
        : 'Notifications are turned off for CertOak in system settings.';
    });
  };

  const restore = () => {
    if (needPro()) return;
    void run(async () => {
      const backup = await pickBackup();
      if (!backup) return null;
      const preview = restorePreview(
        { certifications: certs.length, cycles: cycles.length, entries: entries.length },
        backup,
      );
      const confirmed = await new Promise<boolean>((resolve) => Alert.alert(
        'Replace all records?',
        preview.message,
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
      'Every certification, cycle and credit entry on this device will be removed. Files you exported or backed up elsewhere are not affected. This cannot be undone.',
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

      <SectionLabel icon="pro">Plan</SectionLabel>
      <Body>{pro.isPro ? 'CertOak Pro is active on this device.' : 'Free plan: one certification.'}</Body>
      {!pro.isPro ? <Button icon="pro" label="See Pro" accessibilityLabel="See CertOak Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" icon="restore" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

      <SectionLabel icon="bell">Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
        <Text style={[styles.rowText, { color: p.ink }]}>Cycle, fee and pace reminders{pro.isPro ? '' : ' (Pro)'}</Text>
        <Switch
          accessibilityLabel="Cycle, fee and pace reminders"
          value={reminders && pro.isPro}
          onValueChange={toggleReminders}
          disabled={busy}
          trackColor={{ true: p.signal, false: p.rule }}
        />
      </View>

      <SectionLabel icon="offline">Your records</SectionLabel>
      <Body muted>Your records stay on this device. Sharing a file is separate. The switch below controls anonymous usage statistics used to count monthly active installs; records are not included.</Body>
      <Button kind="quiet" icon="exportTable" label={`Export CSV${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel={`Export evidence ledger as CSV${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${plural(await shareEvidenceCSV(), 'entry', 'entries')}.`); }} />
      <Button kind="quiet" icon="backup" label={`Save backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel={`Save a backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); return null; }); }} />
      <Button kind="quiet" icon="history" label={`Restore backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel={`Restore from backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>
        CertOak is a personal record keeper. Requirements, dates and credits come from you. It never contacts an issuer,
        can't tell if credits were accepted, and is not a compliance certificate. Follow your issuer's renewal rules.
        Not affiliated with any issuer.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.signal, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>Version {Constants.expoConfig?.version ?? '—'}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  rowText: { flex: 1, fontFamily: fonts.body, fontSize: 17 },
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
