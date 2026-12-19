import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { LINKS } from '../src/links';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { DetailsSection, RecordsSection } from '../src/ui/SettingsSections';
import { fonts, space, useBidTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useBidTheme();
  const { settings, refresh } = useRecords();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      {/* Remounts after a restore or delete-all so the fields show the stored values. */}
      <DetailsSection key={JSON.stringify(settings)} settings={settings} run={run} busy={busy} refresh={refresh} />
      <RecordsSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel>About</SectionLabel>
      <Body muted>PaintBid does arithmetic on the measurements and prices you enter. It is not legal, tax or accounting advice. An acceptance record is a note, not an electronic signature.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" icon="privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" icon="info" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? 'unknown'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({ version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' } });
