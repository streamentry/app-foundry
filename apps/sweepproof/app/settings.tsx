import { StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { LINKS } from '../src/links';
import { openWeb } from '../src/services/contact';
import { useRecords } from '../src/state/AppState';
import { Button } from '../src/ui/controls';
import { Banner, Body, Screen, SectionLabel } from '../src/ui/layout';
import { DetailsSection, RecordsSection } from '../src/ui/SettingsSections';
import { fonts, space, useSweepTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useSweepTheme();
  const { prefs } = useRecords();
  const { message, setMessage, busy, run } = useRunner();
  const open = (url: string) => void run(async () => { await openWeb(url); return null; });
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      {/* Remounts after a restore or delete-all so the fields show the stored values. */}
      <DetailsSection key={`${prefs.businessName}|${prefs.businessContact}`} run={run} busy={busy} />
      <RecordsSection run={run} busy={busy} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>SweepProof keeps your own visit records on this device. Times are as recorded by the phone, and nothing is verified.</Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" icon="privacy" onPress={() => open(LINKS.privacy)} />
      <Button kind="quiet" label="Support" icon="message" onPress={() => open(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? 'unknown'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
