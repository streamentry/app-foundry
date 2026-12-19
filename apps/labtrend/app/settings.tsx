import { router } from 'expo-router';
import { Linking, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import { Icon } from '@foundry/icons';
import { saveSettings } from '../src/data/repository';
import { SPANS, type Span } from '../src/domain/index.ts';
import { LINKS } from '../src/links';
import { t } from '../src/i18n';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Row, Screen, SectionLabel } from '../src/ui/components';
import { Choice } from '../src/ui/fields';
import { DataSection } from '../src/ui/settings/DataSection';
import { space, useLabTheme } from '../src/ui/theme';
import { useRunner } from '../src/ui/useRunner';

export default function Settings() {
  const { p } = useLabTheme();
  const { records, refresh, setSpan, span } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const changeSpan = (next: Span) => void run(async () => {
    await saveSettings({ ...records.settings, span: next });
    setSpan(next);
    await refresh();
    return null;
  });
  return (
    <Screen>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
      <Row icon="people" title={t.people} subtitle={t.peopleOnDevice(records.persons.length)} onPress={() => router.push('/people')} trailing={<Icon name="chevronRight" size={16} color={p.muted} />} />
      <SectionLabel icon="chart">{t.chart}</SectionLabel>
      <Choice label={t.opensOn} options={SPANS} labels={t.spanLabels} value={span} onChange={changeSpan} />
      <DataSection run={run} busy={busy} refresh={refresh} />
      <SectionLabel icon="info">{t.about}</SectionLabel>
      <Body muted>{t.aboutText}</Body>
      <Button kind="quiet" icon="privacy" label={t.privacy} accessibilityLabel={t.privacySpoken} onPress={() => void Linking.openURL(LINKS.privacy)} />
      <Button kind="quiet" icon="info" label={t.supportLabel} accessibilityLabel={t.supportSpoken} onPress={() => void Linking.openURL(LINKS.support)} />
      <Text style={[styles.version, { color: p.muted }]}>{t.version(Constants.expoConfig?.version ?? '')}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({ version: { fontSize: 13, marginTop: space.xl, textAlign: 'center' } });
