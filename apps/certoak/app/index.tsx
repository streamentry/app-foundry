import { router } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { canAddAsset } from '@foundry/pro-access';
import { review } from '../src/review';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { counterSpoken } from '../src/domain/dashboard';
import { CertPanel } from '../src/ui/CertPanel';
import { Banner, Body, Button, EmptyState, IconButton, PanelHeader, Screen, SectionLabel } from '../src/ui/components';
import { fonts, space, tabular, useOakTheme } from '../src/ui/theme';

function Counter({ value, label, spoken, color, icon }: { value: number; label: string; spoken: string; color: string; icon: IconName }) {
  const { p } = useOakTheme();
  return (
    <View style={styles.counter} accessible accessibilityLabel={spoken}>
      <Icon name={icon} size={20} color={color} weight="semibold" />
      <Text style={[styles.counterValue, tabular, { color }]}>{String(value).padStart(2, '0')}</Text>
      <Text style={[styles.counterLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export default function Dashboard() {
  const { p } = useOakTheme();
  useReviewAtRest(review);
  const { loading, error, summaries, today } = useRecords();
  const pro = usePro();

  const addCert = () => {
    const gate = canAddAsset(PRO_PLAN, summaries.length, pro.isPro);
    router.push(gate.allowed ? '/cert-form' : { pathname: '/pro', params: { reason: 'certs' } });
  };

  const needsAttention = summaries.filter((s) => s.progress?.status === 'behind' || s.progress?.status === 'endedShort').length;
  const endingSoon = summaries.filter((s) => s.progress && s.progress.daysLeft >= 0 && s.progress.daysLeft <= 90).length;

  return (
    <Screen footer={summaries.length ? <Button icon="add" label="Add certification" onPress={addCert} /> : undefined}>
      <PanelHeader
        icon="certificate"
        reference={`CERTOAK · ${today}`}
        title="Renewal cycles"
        right={<IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.signal} /> : null}

      {!loading && summaries.length === 0 ? (
        <EmptyState icon="certificate" title="Add one certification to start the dial.">
          <Body muted>Credits and dates come from you. On this device, no account.</Body>
          <Button icon="add" label="Add certification" onPress={addCert} />
        </EmptyState>
      ) : null}

      {summaries.length > 0 ? (
        <View style={[styles.counters, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Counter icon="certificate" value={summaries.length} label="tracked" spoken={counterSpoken('tracked', summaries.length)} color={p.ink} />
          <Counter icon="soon" value={needsAttention} label="behind or short" spoken={counterSpoken('attention', needsAttention)} color={needsAttention ? p.behind : p.muted} />
          <Counter icon="calendar" value={endingSoon} label="within 90 days" spoken={counterSpoken('endingSoon', endingSoon)} color={endingSoon ? p.signal : p.muted} />
        </View>
      ) : null}

      {summaries.length > 0 ? <SectionLabel icon="today">Current cycles</SectionLabel> : null}
      {summaries.map((s) => (
        <CertPanel key={s.cert.id} summary={s} onPress={() => router.push({ pathname: '/cert/[id]', params: { id: s.cert.id } })} />
      ))}

      {!pro.isPro && summaries.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one certification. Pro adds more, reminders, CSV evidence ledger and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  counters: { flexDirection: 'row', borderWidth: 1, borderRadius: 4, paddingVertical: space.l },
  counter: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: space.xs },
  counterValue: { fontFamily: fonts.figure, fontSize: 30, fontWeight: '700' },
  counterLabel: { fontFamily: fonts.display, fontSize: 12, fontWeight: '600', letterSpacing: 1.1, marginTop: 2, textAlign: 'center' },
});
