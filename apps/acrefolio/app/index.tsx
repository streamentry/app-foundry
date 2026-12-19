import { router } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { canAddAsset } from '@foundry/pro-access';
import { review } from '../src/review';
import { dueProgress } from '../src/domain/display';
import { describeDue, SYSTEM_LABELS, WORK_LABELS, type SystemSummary } from '../src/domain/property';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, IconButton, Screen, SectionLabel, ServiceCard, SurveyHeader } from '../src/ui/components';
import { fonts, space, SYSTEM_ICON, useAcreTheme } from '../src/ui/theme';

function lastLine(s: SystemSummary): string {
  if (!s.last) return 'No service logged yet';
  const who = s.last.contractor ? ` · ${s.last.contractor}` : '';
  return `Last: ${WORK_LABELS[s.last.work].toLowerCase()} ${s.last.date}${who}`;
}

function Tally({ value, label, color, spoken }: { value: number; label: string; color: string; spoken?: string }) {
  const { p } = useAcreTheme();
  return (
    <View style={styles.tally} accessible accessibilityLabel={spoken ?? `${value} ${label}`}>
      <Text style={[styles.tallyValue, { color }]}>{String(value).padStart(2, '0')}</Text>
      <Text style={[styles.tallyLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export default function Passport() {
  const { p } = useAcreTheme();
  useReviewAtRest(review);
  const { loading, error, summaries, today } = useRecords();
  const pro = usePro();

  const addSystem = () => {
    const gate = canAddAsset(PRO_PLAN, summaries.length, pro.isPro);
    router.push(gate.allowed ? '/system-form' : { pathname: '/pro', params: { reason: 'systems' } });
  };

  const overdue = summaries.filter((s) => s.status === 'overdue').length;
  const soon = summaries.filter((s) => s.status === 'soon').length;

  const settings = <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />;

  return (
    <Screen footer={<Button icon="add" label="Add system" onPress={addSystem} />}>
      <SurveyHeader
        plot={`PARCEL LOG · ${today}`}
        title="Property systems"
        icon="home"
        right={settings}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}

      {!loading && summaries.length === 0 ? (
        <EmptyState icon="drop" title="Start with one system.">
          <Body muted>Septic, well, propane or generator. Kept on this device, no account.</Body>
        </EmptyState>
      ) : null}

      {summaries.length > 0 ? (
        <View style={[styles.tallies, { borderColor: p.rule, backgroundColor: p.paper }]}>
          <Tally value={summaries.length} label="systems" color={p.ink} />
          <Tally value={overdue} label="overdue" color={overdue ? p.overdue : p.muted} />
          <Tally value={soon} label="due ≤30 days" color={soon ? p.soon : p.muted} spoken={`${soon} due within 30 days`} />
        </View>
      ) : null}

      {summaries.length > 0 ? <SectionLabel>By due date</SectionLabel> : null}
      {summaries.map((s) => (
        <ServiceCard
          key={s.system.id}
          title={s.system.name}
          kicker={SYSTEM_LABELS[s.system.kind]}
          kindIcon={SYSTEM_ICON[s.system.kind]}
          status={s.status}
          dueDate={s.due}
          dueLine={describeDue(s)}
          detail={lastLine(s)}
          progress={dueProgress(s.last?.date ?? null, s.due, today)}
          onPress={() => router.push({ pathname: '/system/[id]', params: { id: s.system.id } })}
        />
      ))}

      {!pro.isPro && summaries.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one system. Pro adds more systems, reminders, export and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tallies: { flexDirection: 'row', borderWidth: 1, borderRadius: 4, paddingVertical: space.l },
  tally: { flex: 1, alignItems: 'center' },
  tallyValue: { fontFamily: fonts.mono, fontSize: 28, fontWeight: '700' },
  tallyLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, marginTop: 2, textAlign: 'center' },
});
