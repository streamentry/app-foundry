import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllData } from '../../data/repository';
import { locale, t } from '../../i18n';
import { backupAge, backupWords } from '../../domain/backupAge.ts';
import type { Backup } from '../../domain/index.ts';
import { useApp } from '../../state/AppState';
import { getLastBackupOn, pickBackup, restoreBackup, shareBackup, shareCSV } from '../../services/files';
import { Body, Button, SectionLabel } from '../components';
import { confirm } from '../confirm';
import { dateText } from '../format';
import { space, useLabTheme } from '../theme';

type Run = (task: () => Promise<string | null>) => Promise<void>;

const restoreMessage = (b: Backup): string => t.restoreMessage(b.results.length, b.tests.length, b.medications.length, b.persons.length);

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
  const words = backupWords(age, lastText, t);
  const fresh = age.state === 'recent';

  const backup = () => void run(async () => {
    await shareBackup();
    await loadLastBackup();
    return null;
  });

  const restore = () => void run(async () => {
    const picked = await pickBackup();
    if (!picked) return null;
    if (!(await confirm(t.replaceAllTitle, restoreMessage(picked), t.replace))) return t.restoreCancelled;
    await restoreBackup(picked);
    await refresh();
    await loadLastBackup();
    return t.backupRestored;
  });

  const deleteAll = () => void run(async () => {
    if (!(await confirm(t.deleteAllTitle, t.deleteAllMessage, t.continueLabel))) return null;
    if (!(await confirm(t.deleteEverythingTitle, t.deleteEverythingMessage, t.deleteEverythingAction))) return t.nothingDeleted;
    await deleteAllData();
    await refresh();
    await loadLastBackup();
    return t.allDataDeleted;
  });

  return (
    <>
      <SectionLabel icon="offline">{t.yourData}</SectionLabel>
      <Body muted>{t.staysOnDevice}</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} locale={locale} />
      <View accessible accessibilityLabel={words} style={styles.status}>
        <Icon name={fresh ? 'backup' : 'warning'} size={20} color={fresh ? p.accent : p.outside} />
        <Text style={[styles.statusText, { color: p.ink }]}>{words}</Text>
      </View>
      <Button kind="quiet" icon="exportTable" label={t.exportCsv} accessibilityLabel={t.exportCsvSpoken} disabled={busy}
        onPress={() => void run(async () => t.exportedResults(await shareCSV()))} />
      <Button kind="quiet" icon="backup" label={t.saveBackup} accessibilityLabel={t.saveBackupSpoken} disabled={busy} onPress={backup} />
      <Button kind="quiet" icon="restore" label={t.restoreBackup} accessibilityLabel={t.restoreBackupSpoken} disabled={busy} onPress={restore} />
      <Button kind="danger" icon="delete" label={t.deleteAll} accessibilityLabel={t.deleteAllSpoken} disabled={busy} onPress={deleteAll} />
    </>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingVertical: space.s },
  statusText: { flex: 1, fontSize: 15 },
});
