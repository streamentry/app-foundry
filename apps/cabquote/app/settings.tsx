import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { LINKS } from '../src/links';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { space, useCabTheme } from '../src/ui/theme';
import { BusinessSection, NumbersSection } from '../src/ui/settings/BusinessSection';
import { DataSection } from '../src/ui/settings/DataSection';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useCabTheme();
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <BusinessSection settings={records.settings} locked={records.quotes.length > 0} run={run} busy={busy} refresh={refresh} />
      <NumbersSection counters={records.counters} prefix={records.settings.invoicePrefix} tombstones={records.tombstones} />
      <DataSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>
        CabQuote records the figures you enter and does the arithmetic. It does not collect payments, give tax or legal advice, or replace your
        accounting. An acceptance record is a note, not an electronic signature.
      </Body>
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
