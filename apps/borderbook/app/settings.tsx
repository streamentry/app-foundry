import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { SCOPE_NOTE } from '../src/domain/index.ts';
import { LINKS } from '../src/links';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { DataSection } from '../src/ui/settings/DataSection';
import { DisplaySection } from '../src/ui/settings/DisplaySection';
import { space, useBorderTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useBorderTheme();
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <DisplaySection key={`${records.settings.nearDays}${records.settings.homeCurrency}`} settings={records.settings} run={run} busy={busy} refresh={refresh} />
      <DataSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>{SCOPE_NOTE}</Body>
      <Button kind="quiet" icon="privacy" label="Privacy" accessibilityLabel="Open the privacy page" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" accessibilityLabel="Open the support page" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
