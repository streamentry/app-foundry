import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { canAddAsset } from '@foundry/pro-access';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { CertPanel } from '../src/ui/CertPanel';
import { Banner, Body, Button, HeaderLink, PanelHeader, Screen, SectionLabel } from '../src/ui/components';
import { fonts, space, tabular, useOakTheme } from '../src/ui/theme';

function Counter({ value, label, color }: { value: number; label: string; color: string }) {
  const { p } = useOakTheme();
  return (
    <View style={styles.counter} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.counterValue, tabular, { color }]}>{String(value).padStart(2, '0')}</Text>
      <Text style={[styles.counterLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export default function Dashboard() {
  const { p } = useOakTheme();
  const { loading, error, summaries, today } = useRecords();
  const pro = usePro();

  const addCert = () => {
    const gate = canAddAsset(PRO_PLAN, summaries.length, pro.isPro);
    router.push(gate.allowed ? '/cert-form' : { pathname: '/pro', params: { reason: 'certs' } });
  };

  const needsAttention = summaries.filter((s) => s.progress?.status === 'behind' || s.progress?.status === 'endedShort').length;
  const endingSoon = summaries.filter((s) => s.progress && s.progress.daysLeft >= 0 && s.progress.daysLeft <= 90).length;

  return (
    <Screen footer={<Button label={summaries.length ? 'Add a certification' : 'Add your first certification'} onPress={addCert} />}>
      <PanelHeader
        reference={`CERTOAK · ${today}`}
        title="Renewal cycles"
        note="Credits logged against each cycle, time left, and the pace you need — from what you enter."
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.signal} /> : null}

      {!loading && summaries.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Add one certification to start the dial.</Text>
          <Body muted>
            Enter the cycle dates and the credits you need, as your issuer states them. Then log each course, webinar or
            conference with its evidence. CertOak shows what you have logged, how much time is left and the pace you
            need. Everything stays on this device — no account.
          </Body>
        </View>
      ) : null}

      {summaries.length > 0 ? (
        <View style={[styles.counters, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Counter value={summaries.length} label="tracked" color={p.ink} />
          <Counter value={needsAttention} label="behind or short" color={needsAttention ? p.behind : p.muted} />
          <Counter value={endingSoon} label="end ≤ 90 days" color={endingSoon ? p.signal : p.muted} />
        </View>
      ) : null}

      {summaries.length > 0 ? <SectionLabel>Current cycles</SectionLabel> : null}
      {summaries.map((s) => (
        <CertPanel key={s.cert.id} summary={s} onPress={() => router.push({ pathname: '/cert/[id]', params: { id: s.cert.id } })} />
      ))}

      {!pro.isPro && summaries.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one certification with unlimited credit entries. Pro adds more certifications, reminders, the CSV evidence ledger and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: 4, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.body, fontSize: 22, lineHeight: 28, fontWeight: '800', marginBottom: space.s },
  counters: { flexDirection: 'row', borderWidth: 1, borderRadius: 4, paddingVertical: space.l },
  counter: { flex: 1, alignItems: 'center', paddingHorizontal: space.xs },
  counterValue: { fontFamily: fonts.figure, fontSize: 30, fontWeight: '700' },
  counterLabel: { fontFamily: fonts.display, fontSize: 12, fontWeight: '600', letterSpacing: 1.1, marginTop: 2, textAlign: 'center' },
});
