import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { LINKS } from '../src/links';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { ChildrenSection } from '../src/ui/settings/ChildrenSection';
import { CurrencySection } from '../src/ui/settings/CurrencySection';
import { DataSection } from '../src/ui/settings/DataSection';
import { space, useBinderTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useBinderTheme();
  const { records, activeChild, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <ChildrenSection children={records.children} activeId={activeChild?.id ?? null} />
      <CurrencySection settings={records.settings} locked={records.claims.length > 0} run={run} busy={busy} refresh={refresh} />
      <DataSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>Your notes. Not legal, educational or insurance advice.</Body>
      <Button kind="quiet" icon="privacy" label="Privacy" accessibilityLabel="Open the privacy page" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" accessibilityLabel="Open the support page" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
