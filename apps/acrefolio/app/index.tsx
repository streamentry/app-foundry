import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { canAddAsset } from '@foundry/pro-access';
import { describeDue, SYSTEM_LABELS, WORK_LABELS, type SystemSummary } from '../src/domain/property';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel, ServiceCard, SurveyHeader } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useAcreTheme } from '../src/ui/theme';

function lastLine(s: SystemSummary): string {
  if (!s.last) return 'No service logged yet';
  const who = s.last.contractor ? ` · ${s.last.contractor}` : '';
  return `Last: ${WORK_LABELS[s.last.work].toLowerCase()} ${s.last.date}${who}`;
}

function Tally({ value, label, color }: { value: number; label: string; color: string }) {
  const { p } = useAcreTheme();
  return (
    <View style={styles.tally} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.tallyValue, { color }]}>{String(value).padStart(2, '0')}</Text>
      <Text style={[styles.tallyLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export default function Passport() {
  const { p } = useAcreTheme();
  const { loading, error, summaries, today } = useRecords();
  const pro = usePro();

  const addSystem = () => {
    const gate = canAddAsset(PRO_PLAN, summaries.length, pro.isPro);
    router.push(gate.allowed ? '/system-form' : { pathname: '/pro', params: { reason: 'systems' } });
  };

  const overdue = summaries.filter((s) => s.status === 'overdue').length;
  const soon = summaries.filter((s) => s.status === 'soon').length;

  const settings = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Settings"
      onPress={() => router.push('/settings')}
      style={styles.settings}
    >
      <Text style={[styles.settingsText, { color: p.accent }]}>Settings</Text>
    </Pressable>
  );

  return (
    <Screen footer={<Button label={summaries.length ? 'Add a system' : 'Add your first system'} onPress={addSystem} />}>
      <SurveyHeader
        plot={`PARCEL LOG · ${today}`}
        title="Property systems"
        note="Septic, well and the rest of what keeps the place running — with every service on record."
        right={settings}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}

      {!loading && summaries.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Start with one system.</Text>
          <Body muted>
            Add your septic tank, well, propane tank or generator. Log each pump-out, test or repair as it happens,
            and Acrefolio keeps the dates, contractors and costs together — on this device, with no account.
          </Body>
        </View>
      ) : null}

      {summaries.length > 0 ? (
        <View style={[styles.tallies, { borderColor: p.rule, backgroundColor: p.paper }]}>
          <Tally value={summaries.length} label="systems" color={p.ink} />
          <Tally value={overdue} label="overdue" color={overdue ? p.overdue : p.muted} />
          <Tally value={soon} label="due ≤30 days" color={soon ? p.soon : p.muted} />
        </View>
      ) : null}

      {summaries.length > 0 ? <SectionLabel>By due date</SectionLabel> : null}
      {summaries.map((s) => (
        <ServiceCard
          key={s.system.id}
          title={s.system.name}
          kicker={SYSTEM_LABELS[s.system.kind]}
          status={s.status}
          dueDate={s.due}
          dueLine={describeDue(s)}
          detail={lastLine(s)}
          onPress={() => router.push({ pathname: '/system/[id]', params: { id: s.system.id } })}
        />
      ))}

      {!pro.isPro && summaries.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one system with unlimited service history. Pro adds more systems, reminders, export and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  settings: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  settingsText: { fontSize: 16, fontWeight: '600' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 4, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 24, fontWeight: '700', marginBottom: space.s },
  tallies: { flexDirection: 'row', borderWidth: 1, borderRadius: 4, paddingVertical: space.l },
  tally: { flex: 1, alignItems: 'center' },
  tallyValue: { fontFamily: fonts.mono, fontSize: 28, fontWeight: '700' },
  tallyLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, marginTop: 2, textAlign: 'center' },
});
