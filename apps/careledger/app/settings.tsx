import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { LINKS } from '../src/links';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { CurrencySection } from '../src/ui/settings/CurrencySection';
import { DataSection } from '../src/ui/settings/DataSection';
import { PeopleSection } from '../src/ui/settings/PeopleSection';
import { space, useLedgerTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useLedgerTheme();
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <PeopleSection people={records.recipients} />
      <CurrencySection settings={records.settings} locked={records.bills.length + records.expenses.length > 0} run={run} busy={busy} refresh={refresh} />
      <DataSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>Your records only. Not medical, billing or legal advice.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" icon="privacy" label="Privacy" accessibilityLabel="Open the privacy page" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" accessibilityLabel="Open the support page" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
