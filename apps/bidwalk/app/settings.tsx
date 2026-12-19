import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { LINKS } from '../src/links';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, PageHeader, Screen, SectionLabel } from '../src/ui/components';
import { DetailsSection, RecordsSection } from '../src/ui/SettingsSections';
import { fonts, space, useWalkTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useWalkTheme();
  const { settings, refresh } = useRecords();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      <PageHeader icon="business" reference="BIDWALK" title={settings.businessName || 'Your business'} />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      {/* Remounts after a restore or delete-all so the fields show the stored values. */}
      <DetailsSection
        key={`${settings.businessName}|${settings.businessContact}|${settings.defaultMarkupBps}|${settings.defaultContingencyBps}`}
        settings={settings} run={run} busy={busy} refresh={refresh}
      />
      <RecordsSection run={run} busy={busy} refresh={refresh} />

      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>
        BidWalk writes down what you enter and adds it up. It gives no legal, tax or licensing advice. An acceptance record
        notes who agreed, when and how; it is not an electronic signature.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" icon="privacy" label="Privacy" accessibilityLabel="Open the privacy page" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" accessibilityLabel="Open the support page" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? 'unknown'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
