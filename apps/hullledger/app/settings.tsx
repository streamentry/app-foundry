import { useEffect, useState } from 'react';
import { Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { deleteAllRecords } from '../src/data/repository';
import { plural } from '../src/domain';
import { pickBackup, restoreBackup, shareBackup, shareLedgerCSV } from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { errorText, usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { confirmDestructive } from '../src/ui/prompts';
import { MIN_TARGET, space, useChartTheme } from '../src/ui/theme';

export default function Settings() {
  const { p } = useChartTheme();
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
        `This backup has ${plural(backup.vessels.length, 'vessel')}, ${plural(backup.entries.length, 'logged service')}, ${plural(backup.readings.length, 'meter reading')} and ${plural(backup.equipment.length, 'equipment date')}. Everything currently in HullLedger will be replaced. This cannot be undone.`,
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

      <SectionLabel>Plan</SectionLabel>
      <Body>{pro.isPro ? 'HullLedger Pro is active on this device.' : 'Free plan: one vessel, unlimited items and logs.'}</Body>
      {!pro.isPro ? <Button label="See HullLedger Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

      <SectionLabel>Reminders</SectionLabel>
      <View style={[styles.row, { borderColor: p.rule }]}>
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
        Reminders follow dates only. Engine-hour limits can't be predicted in time — they update when you log the hour meter.
      </Body>

      <SectionLabel>Your records</SectionLabel>
      <Body muted>Everything stays on this device. Nothing is uploaded unless you choose where to send a file.</Body>
      <Button kind="quiet" label={`Export CSV${proSuffix}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${plural(await shareLedgerCSV(), 'row')}.`); }} />
      <Button kind="quiet" label={`Save a backup${proSuffix}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); return null; }); }} />
      <Button kind="quiet" label={`Restore from backup${proSuffix}`} disabled={busy} onPress={restore} />
      <Button kind="danger" label="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        HullLedger is a record keeper. It is not a safety certification, inspection or regulatory compliance tool, and it
        never tells you that a boat or its equipment is safe, approved or compliant. Service intervals and expiry dates come
        only from you — follow your engine manual, mechanic, equipment labels and local boating authority.
      </Body>
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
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
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
