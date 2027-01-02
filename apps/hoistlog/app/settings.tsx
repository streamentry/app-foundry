import { useEffect, useState } from 'react';
import { Alert, Linking, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { deleteAllRecords } from '../src/data/repository';
import {
  pickBackup, restoreBackup, shareBackup, shareFindings, shareTaskStatus, shareVisitLog,
} from '../src/services/files';
import { disableSummary, enableSummary, summaryEnabled } from '../src/services/reminders';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { localizeError, t } from '../src/i18n';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { ToggleRow } from '../src/ui/controls';
import { space, useHoistTheme } from '../src/ui/theme';

function confirm(title: string, message: string, action: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => Alert.alert(
    title, message,
    [{ text: t.common.cancel, style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}

export default function Settings() {
  const { p } = useHoistTheme();
  const { refresh } = useRecords();
  const [summary, setSummary] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { summaryEnabled().then(setSummary).catch(() => setSummary(false)); }, []);

  const run = async (task: () => Promise<string | null>) => {
    setBusy(true);
    setMessage(null);
    try {
      const text = await task();
      if (text) setMessage({ text, tone: 'info' });
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? localizeError(e.message, t) : t.common.somethingWrong, tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const toggleSummary = (on: boolean) => void run(async () => {
    if (!on) { await disableSummary(); setSummary(false); return t.settings.summaryOff; }
    const ok = await enableSummary();
    setSummary(ok);
    return ok ? t.settings.summaryOn : t.settings.notificationsOff;
  });

  const restore = () => void run(async () => {
    const backup = await pickBackup();
    if (!backup) return null;
    const text = t.settings.backupSummary({
      buildings: backup.buildings.length, units: backup.units.length, tasks: backup.tasks.length,
      visits: backup.visits.length, findings: backup.findings.length,
    });
    if (!(await confirm(t.settings.replaceTitle, text, t.settings.replace))) return t.settings.restoreCancelled;
    await restoreBackup(backup);
    await refresh();
    return t.settings.backupRestored;
  });

  const deleteAll = () => {
    Alert.alert(
      t.settings.deleteAllTitle,
      t.settings.deleteAllBody,
      [
        { text: t.common.cancel, style: 'cancel' },
        {
          text: t.settings.continue, style: 'destructive', onPress: () => Alert.alert(
            t.settings.deleteEverythingTitle,
            t.settings.deleteEverythingBody,
            [
              { text: t.common.cancel, style: 'cancel' },
              {
                text: t.settings.deleteEverything, style: 'destructive', onPress: () => void run(async () => {
                  await deleteAllRecords();
                  await refresh();
                  return t.settings.allDeleted;
                }),
              },
            ],
          ),
        },
      ],
    );
  };

  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>{t.settings.sectionTemplates}</SectionLabel>
      <Body muted>{t.settings.templatesNote}</Body>
      <Button kind="quiet" label={t.settings.editTemplates} icon="list" onPress={() => router.push('/templates')} />

      <SectionLabel>{t.settings.sectionReminder}</SectionLabel>
      <ToggleRow
        label={t.settings.monthlySummary}
        value={summary}
        onChange={toggleSummary}
        disabled={busy}
        help={t.settings.summaryHelp}
      />

      <SectionLabel>{t.settings.sectionRecords}</SectionLabel>
      <Body muted>{t.settings.recordsNote}</Body>
      <Button kind="quiet" label={t.settings.exportVisits} icon="exportTable" hint={t.settings.exportVisitsHint} disabled={busy}
        onPress={() => void run(async () => t.settings.exportedVisits(await shareVisitLog()))} />
      <Button kind="quiet" label={t.settings.exportTasks} icon="exportTable" hint={t.settings.exportTasksHint} disabled={busy}
        onPress={() => void run(async () => t.settings.exportedTasks(await shareTaskStatus()))} />
      <Button kind="quiet" label={t.settings.exportFindings} icon="exportTable" disabled={busy}
        onPress={() => void run(async () => t.settings.exportedFindings(await shareFindings()))} />
      <Button kind="quiet" label={t.settings.saveBackup} icon="backup" disabled={busy} onPress={() => void run(async () => { await shareBackup(); return null; })} />
      <Button kind="quiet" label={t.settings.restoreBackup} icon="restore" disabled={busy} onPress={restore} />
      <Button kind="danger" label={t.settings.deleteAllRecords} icon="delete" disabled={busy} onPress={deleteAll} />

      <SectionLabel>{t.settings.sectionAbout}</SectionLabel>
      <Body muted>{t.settings.aboutBody}</Body>
      <Body muted>{t.settings.accessNotesNote}</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label={t.settings.privacy} icon="privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label={t.settings.support} icon="message" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{t.common.version(Constants.expoConfig?.version ?? '—')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
