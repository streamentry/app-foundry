import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { LINKS } from '../src/links';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel } from '../src/ui/components';
import { space, useLedgerTheme } from '../src/ui/theme';
import { BusinessSection, ListsSection } from '../src/ui/settings/BusinessSection';
import { DataSection } from '../src/ui/settings/DataSection';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useLedgerTheme();
  const { records, refresh } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <BusinessSection
        settings={records.settings}
        currencyLocked={records.entries.length > 0}
        monthLocked={records.quarterEvents.length > 0}
        run={run}
        busy={busy}
        refresh={refresh}
      />
      <ListsSection rateCount={records.rates.length} categoryCount={records.categories.length} />
      <DataSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel icon="info">About</SectionLabel>
      <Body muted>A record of your entries. Not tax or accounting advice. Nothing is filed.</Body>
      <Button kind="quiet" icon="privacy" label="Privacy" accessibilityLabel="Open the privacy page" onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label="Support" accessibilityLabel="Open the support page" onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{`Version ${Constants.expoConfig?.version ?? ''}`}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' },
});
