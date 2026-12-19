import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { useRecords } from '../src/state/AppState';
import { LINKS } from '../src/links';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { DetailsSection, RecordsSection } from '../src/ui/SettingsSections';
import { fonts, space, useSlipTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useSlipTheme();
  const { settings, refresh } = useRecords();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      {/* Remounts after a restore or delete-all so the fields show the stored values. */}
      <DetailsSection key={`${settings.businessName}|${settings.businessContact}|${settings.defaultTaxBps}`} settings={settings} run={run} busy={busy} refresh={refresh} />
      <RecordsSection run={run} busy={busy} refresh={refresh} />

      <SectionLabel>About</SectionLabel>
      <Body muted>
        ChangeSlip is a record keeper for change orders. It writes down what you enter and adds it up. It does not give legal,
        tax or accounting advice. An approval record notes who agreed, when and how; it is not an electronic signature and
        has no legal effect of its own. Check your contract for how changes must be agreed.
      </Body>
      <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.accent, border: p.rule, surface: p.panel }} />
      <Button kind="quiet" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? 'unknown'}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontFamily: fonts.body, fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
