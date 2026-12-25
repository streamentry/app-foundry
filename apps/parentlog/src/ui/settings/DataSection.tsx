import { Icon } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { deleteAllData, readLastBackupAt } from '../../data/repository';
import { backupAge, type Backup } from '../../domain/index.ts';
import { pickBackup, purgeExportCache, restoreBackup, shareBackup, shareCSV } from '../../services/files';
import { Body, Button, SectionLabel } from '../components';
import { confirm } from '../confirm';
import { plural } from '../format';
import { useApp } from '../../state/AppState';
import { useLogTheme } from '../theme';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const restoreMessage = (b: Backup): string => `This backup has ${plural(b.entries.length, 'entry', 'entries')}. Everything currently in ParentLog will be replaced. Entry numbers already used are skipped, not reused. This cannot be undone.`;

/** Export, backup, restore and delete-all. Restore asks once; delete-all asks twice. */
export function DataSection({ run, busy, refresh }: { run: Run; busy: boolean; refresh: () => Promise<void> }) {
  const { p } = useLogTheme();
  const { entries } = useApp();
  // undefined while loading or if unreadable: the row stays hidden. Bookkeeping only, so a read error must not block the screen.
  const [lastBackupAt, setLastBackupAt] = useState<string | null | undefined>(undefined);
  const readBackupAt = useCallback(async () => {
    try {
      setLastBackupAt(await readLastBackupAt());
    } catch {
      setLastBackupAt(undefined);
    }
  }, []);
  useEffect(() => { void readBackupAt(); }, [readBackupAt]);
  const age = lastBackupAt === undefined ? null : backupAge(lastBackupAt, new Date().toISOString(), entries.length);

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    if (!(await confirm('Replace all entries?', restoreMessage(backup), 'Replace'))) return 'Restore cancelled. Nothing was changed.';
    await restoreBackup(backup);
    await refresh();
    return 'Backup restored.';
  });

  const deleteAll = () => void run(async () => {
    if (!(await confirm('Delete all data?', 'Every entry, revision, child name and setting on this phone will be removed. Files you exported elsewhere are not affected.', 'Continue'))) return null;
    if (!(await confirm('Delete everything?', 'This is the last step. Everything is erased, entry numbers start again from 1, and this cannot be undone.', 'Delete everything'))) return 'Nothing was deleted.';
    await deleteAllData();
    purgeExportCache();
    await readBackupAt();
    await refresh();
    return 'All data was deleted from this phone.';
  });

  return (
    <>
      <SectionLabel icon="offline">Your data</SectionLabel>
      <Body muted>Entries stay on this phone. Anonymous usage statistics are on until you turn them off here.</Body>
      {age ? (
        <View style={styles.ageRow} accessible accessibilityLabel={age.stale ? `${age.words}, consider saving a backup` : age.words}>
          <Icon name={age.stale ? 'warning' : 'backup'} size={16} color={age.stale ? p.late : p.muted} />
          <Text style={[styles.ageText, { color: p.muted }]}>{age.words}</Text>
        </View>
      ) : null}
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" icon="exportTable" label="Export CSV" accessibilityLabel="Export every entry as CSV" disabled={busy}
        onPress={() => void run(async () => `Exported ${plural(await shareCSV(), 'entry', 'entries')}.`)} />
      <Button kind="quiet" icon="backup" label="Save backup" accessibilityLabel="Save a backup file" disabled={busy} onPress={() => void run(async () => { await shareBackup(); await readBackupAt(); return null; })} />
      <Button kind="quiet" icon="restore" label="Restore backup" accessibilityLabel="Restore from a backup file" disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label="Delete all" accessibilityLabel="Delete all data" disabled={busy} onPress={deleteAll} />
    </>
  );
}

const styles = StyleSheet.create({
  ageRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  ageText: { fontSize: 15 },
});
