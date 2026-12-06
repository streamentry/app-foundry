import { useCallback, useRef, useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { saveSettings } from '../src/data/repository';
import { formatPercent, parseSettingsForm, toEditText } from '../src/domain/index.ts';
import { LINKS } from '../src/links';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { space, useLogTheme } from '../src/ui/theme';
import { DataSection } from '../src/ui/settings/DataSection';
import { HouseholdSection, type HouseholdValues } from '../src/ui/settings/HouseholdSection';
import { useRunner } from '../src/ui/useRunner';

type Runner = ReturnType<typeof useRunner>;

export default function Settings() {
  const { refresh } = useApp();
  const runner = useRunner();
  const [version, setVersion] = useState(0);
  /** After a restore or delete-all the form is rebuilt from the new records, so Save can never write stale values back. */
  const reload = useCallback(async () => { await refresh(); setVersion((v) => v + 1); }, [refresh]);
  return <SettingsScreen key={version} runner={runner} reload={reload} />;
}

function SettingsScreen({ runner, reload }: { runner: Runner; reload: () => Promise<void> }) {
  const { p } = useLogTheme();
  const { records, sep, refresh } = useApp();
  const { settings } = records;
  const { message, setMessage, busy, run } = runner;
  const locked = useRef(records.entries.some((e) => e.kind === 'expense')).current;
  const [values, setValues] = useState<HouseholdValues>({
    label: settings.otherParentLabel, kids: settings.children, grace: settings.graceMinutes,
    share: settings.otherShareBps === null ? '' : toEditText(formatPercent(settings.otherShareBps), sep), currency: settings.currency,
  });

  const save = () => void run(async () => {
    await saveSettings(parseSettingsForm({
      setupDone: true, otherParentLabel: values.label, children: values.kids, graceMinutes: values.grace, shareText: values.share, currency: values.currency, sep,
    }));
    hapticSuccess();
    await refresh();
    return 'Saved.';
  });

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel="Save settings" onPress={save} disabled={busy} />}>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <HouseholdSection values={values} onChange={setValues} currencyLocked={locked} />
      <DataSection run={run} busy={busy} refresh={reload} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>A personal record. Not legal advice.</Body>
      <Button kind="quiet" icon="privacy" label="Privacy" accessibilityLabel="Open the privacy page" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" accessibilityLabel="Open the support page" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
