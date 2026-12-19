import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllData } from '../../data/repository';
import { backupAge, backupWords } from '../../domain/backupAge.ts';
import type { Backup } from '../../domain/index.ts';
import { useApp } from '../../state/AppState';
import { getLastBackupOn, pickBackup, restoreBackup, shareBackup, shareCSV } from '../../services/files';
import { Body, Button, SectionLabel } from '../components';
import { confirm } from '../confirm';
import { dateText, plural } from '../format';
import { space, useLabTheme } from '../theme';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const restoreMessage = (b: Backup): string => `This backup has ${plural(b.results.length, 'result', 'results')}, ${plural(b.tests.length, 'test', 'tests')}, ${plural(b.medications.length, 'medication', 'medications')} and ${plural(b.persons.length, 'person', 'people')}. Everything currently in LabTrend will be replaced. This cannot be undone.`;

/** Export, backup, restore and delete-all. Restore asks once and keeps current data if cancelled; delete-all asks twice. Shows how fresh the last backup file is. */
export function DataSection({ run, busy, refresh }: { run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const { p } = useLabTheme();
  const { today } = useApp();
  const [lastOn, setLastOn] = useState<string | null>(null);

  const loadLastBackup = useCallback(async () => {
    try {
      setLastOn(await getLastBackupOn());
    } catch {
      // An unreadable preference is shown as "no backup yet" rather than blocking the section.
      setLastOn(null);
    }
  }, []);

  useEffect(() => {
    void loadLastBackup();
  }, [loadLastBackup]);

  const age = backupAge(lastOn, today);
  const lastText = lastOn !== null && age.state !== 'never' ? dateText(lastOn) : '';
  const words = backupWords(age, lastText);
  const fresh = age.state === 'recent';

  const backup = () => void run(async () => {
    await shareBackup();
    await loadLastBackup();
    return null;
  });

  const restore = () => void run(async () => {
    const picked = await pickBackup();
    if (!picked) return null;
    if (!(await confirm('Replace all records?', restoreMessage(picked), 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(picked);
    await refresh();
    await loadLastBackup();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    if (!(await confirm('Delete all data?', 'Every person, test, result and medication on this device will be removed. Files you saved elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirm('Delete everything?', 'This is the last step. Everything is erased and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllData();
    await refresh();
    await loadLastBackup();
    return 'All data was deleted from this device.';
  });

  return (
    <>
      <SectionLabel icon="offline">Your data</SectionLabel>
      <Body muted>Entries stay on this device. Anonymous usage statistics are on until you turn them off here.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <View accessible accessibilityLabel={words} style={styles.status}>
        <Icon name={fresh ? 'backup' : 'warning'} size={20} color={fresh ? p.accent : p.outside} />
        <Text style={[styles.statusText, { color: p.ink }]}>{words}</Text>
      </View>
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export results and medications as CSV" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareCSV(), 'result', 'results')}.`)} />
      <Button kind="quiet" icon="backup" label="Save backup" accessibilityLabel="Save a backup file" disabled={busy} onPress={backup} />
      <Button kind="quiet" icon="restore" label="Restore backup" accessibilityLabel="Restore from a backup file" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all data" disabled={busy} onPress={deleteAll} />
    </>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingVertical: space.s },
  statusText: { flex: 1, fontSize: 15 },
});
