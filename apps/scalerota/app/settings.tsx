import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import {
  discardRecoveryCopy, pickBackup, readRecoveryCopy, restoreBackup, saveRecoveryCopy, shareBackup, shareCareCSV,
  undoFromRecoveryCopy,
} from '../src/services/files';
import { disableReminders, enableReminders, remindersEnabled } from '../src/services/reminders';
import { usePro, useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { describeRecovery, recoveryAge } from '../src/domain/recovery';
import type { Backup } from '../src/domain/roster';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useScaleTheme } from '../src/ui/theme';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

const RECOVERY_NOTE = ' A recovery copy of your current records stays on this device until you discard it.';

export default function Settings() {
  const { p } = useScaleTheme();
  const pro = usePro();
  const { refresh } = useRecords();
  const [reminders, setReminders] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [recovery, setRecovery] = useState<Backup | null>(null);

  useEffect(() => { remindersEnabled().then(setReminders).catch(() => setReminders(false)); }, []);

  const loadRecovery = useCallback(async (): Promise<void> => {
    try {
      setRecovery(await readRecoveryCopy());
    } catch {
      setRecovery(null);
      setMessage({ text: 'The recovery copy could not be read.', tone: 'error' });
    }
  }, []);

  useEffect(() => { void loadRecovery(); }, [loadRecovery]);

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
    await loadRecovery();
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
        `This backup has ${plural(backup.animals.length, 'animal', 'animals')} and ${plural(backup.events.length, 'log entry', 'log entries')}. Everything currently in ScaleRota will be replaced.${RECOVERY_NOTE}`,
        [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: 'Replace', style: 'destructive', onPress: () => resolve(true) }],
        { cancelable: true, onDismiss: () => resolve(false) },
      ));
      if (!confirmed) return 'Restore cancelled. Nothing was changed.';
      const saved = await saveRecoveryCopy();
      await restoreBackup(backup);
      await refresh();
      return saved ? 'Backup restored. Undo it from Recovery copy.' : 'Backup restored.';
    });
  };

  const deleteAll = () => {
    Alert.alert(
      'Delete all records?',
      'Every animal and log entry on this device will be removed. A recovery copy stays on this device until you discard it. Files you exported elsewhere are not affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything', style: 'destructive', onPress: () => void run(async () => {
            const saved = await saveRecoveryCopy();
            await deleteAllRecords();
            await refresh();
            return saved ? 'All records were deleted. Undo it from Recovery copy.' : 'All records were deleted from this device.';
          }),
        },
      ],
    );
  };

  const undoRecovery = () => {
    Alert.alert(
      'Put the recovery copy back?',
      'Your current records will be replaced by the recovery copy. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Put back', style: 'destructive', onPress: () => void run(async () => {
            await undoFromRecoveryCopy();
            await refresh();
            return 'Recovery copy put back.';
          }),
        },
      ],
    );
  };

  const discardRecovery = () => {
    Alert.alert(
      'Discard the recovery copy?',
      'You will not be able to undo the last restore or delete.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard', style: 'destructive', onPress: () => void run(async () => {
            await discardRecoveryCopy();
            return 'Recovery copy discarded.';
          }),
        },
      ],
    );
  };

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      {recovery ? (
        <>
          <SectionLabel icon="restore">Recovery copy</SectionLabel>
          <Body>{`${describeRecovery(recovery)}, ${recoveryAge(recovery.exportedAt, new Date())}.`}</Body>
          <Button icon="undo" label="Undo" accessibilityLabel="Undo with the recovery copy" disabled={busy} onPress={undoRecovery} />
          <Button kind="quiet" icon="delete" label="Discard" accessibilityLabel="Discard the recovery copy" disabled={busy} onPress={discardRecovery} />
        </>
      ) : null}

      <SectionLabel icon="pro">Plan</SectionLabel>
      <Body>{pro.isPro ? 'ScaleRota Pro is active on this device.' : 'Free plan: one animal.'}</Body>
      {!pro.isPro ? <Button kind={recovery ? 'quiet' : 'primary'} icon="pro" label="See Pro" accessibilityLabel="See ScaleRota Pro" onPress={() => router.push('/pro')} /> : null}
      <Button kind="quiet" icon="restore" label="Restore purchases" disabled={pro.busy} onPress={() => void pro.restore()} />

      <SectionLabel icon="bell">Reminders</SectionLabel>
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
      <Body muted>Uses each animal's own interval. No schedules suggested.</Body>

      <SectionLabel icon="offline">Your records</SectionLabel>
      <Body muted>Records stay on this device. Anonymous usage statistics are on until you turn them off here.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.tile }} />
      <Button kind="quiet" icon="exportTable" label={`Export CSV${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => `Exported ${plural(await shareCareCSV(), 'log entry', 'log entries')}.`); }} />
      <Button kind="quiet" icon="backup" label={`Save backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel={`Save a backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy}
        onPress={() => { if (!needPro()) void run(async () => { await shareBackup(); return null; }); }} />
      <Button kind="quiet" icon="history" label={`Restore backup${pro.isPro ? '' : ' (Pro)'}`} accessibilityLabel={`Restore from backup${pro.isPro ? '' : ' (Pro)'}`} disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all records" disabled={busy} onPress={deleteAll} />

      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>
        ScaleRota is a record keeper. It gives no veterinary, health or husbandry advice and doesn&apos;t interpret
        refusals, sheds or weight changes. If you&apos;re worried about your animal, contact a reptile veterinarian.
      </Body>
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
