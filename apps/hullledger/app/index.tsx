import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { useReviewAtRest } from '@foundry/review-request';
import { canAddAsset } from '@foundry/pro-access';
import { formatHours, plural, spokenText, VESSEL_LABELS, type VesselSummary } from '../src/domain';
import { review } from '../src/review';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { ChartHeader, CompassMark, StatusTag } from '../src/ui/chart';
import { Banner, Body, Button, EmptyState, IconButton, Screen } from '../src/ui/components';
import { fonts, MIN_TARGET, soundingText, space, useChartTheme, type Tone } from '../src/ui/theme';

function overall(v: VesselSummary): { word: string; tone: Tone } {
  if (v.attention > 0) return { word: `${v.attention} NEED ATTENTION`, tone: 'overdue' };
  if (v.upcoming > 0) return { word: `${v.upcoming} COMING UP`, tone: 'soon' };
  if (v.services.length + v.equipment.length === 0) return { word: 'NOTHING TRACKED', tone: 'none' };
  return { word: 'NOTHING DUE SOON', tone: 'ahead' };
}

function VesselPanel({ v }: { v: VesselSummary }) {
  const { p } = useChartTheme();
  const tag = overall(v);
  const meter = v.meter.display !== null ? `${formatHours(v.meter.display)} h` : '—';
  const meterNote = v.meter.date ? `read ${v.meter.date}` : 'no meter reading yet';
  const subtitle = [VESSEL_LABELS[v.vessel.type], v.vessel.registration].filter(Boolean).join(' · ');
  const prep = v.checklist.total ? `Launch prep ${v.checklist.done} of ${v.checklist.total}` : 'No launch-prep list yet';
  const tracked = `${plural(v.services.length, 'service item')} · ${plural(v.equipment.length, 'equipment date')}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenText(`${v.vessel.name}, ${subtitle}. ${tag.word.toLowerCase()}. Meter ${meter}, ${meterNote}. ${tracked}. ${prep}.`)}
      accessibilityHint="Opens this vessel's ledger"
      onPress={() => router.push({ pathname: '/vessel/[id]', params: { id: v.vessel.id } })}
      style={({ pressed }) => [styles.panel, { borderColor: p.ink, backgroundColor: pressed ? p.depth : p.paper }]}
    >
      <View style={[styles.panelInner, { borderColor: p.ink }]}>
        <View style={styles.panelTop}>
          <Icon name="boat" size={28} color={p.accent} />
          <View style={styles.flex}>
            <Text style={[styles.name, { color: p.ink }]}>{v.vessel.name}</Text>
            <Text style={[styles.sub, { color: p.muted }]}>{subtitle}</Text>
          </View>
          <View style={styles.meter}>
            <Text style={[styles.meterValue, { color: p.ink }]}>{meter}</Text>
            <Text style={[styles.sub, { color: p.muted }]}>{meterNote}</Text>
          </View>
        </View>
        <View style={[styles.panelFoot, { borderTopColor: p.rule }]}>
          <StatusTag word={tag.word} tone={tag.tone} />
          <View style={styles.footLine}>
            <Icon name="wrench" size={14} color={p.muted} />
            <Text style={[styles.sub, { color: p.muted }]}>{tracked}</Text>
          </View>
          <View style={styles.footLine}>
            <Icon name="list" size={14} color={p.muted} />
            <Text style={[styles.sub, { color: p.muted }]}>{prep}</Text>
          </View>
          <Icon name="chevronRight" size={16} color={p.muted} weight="semibold" style={styles.panelChevron} />
        </View>
      </View>
    </Pressable>
  );
}

export default function Fleet() {
  useReviewAtRest(review);
  const { p } = useChartTheme();
  const { loading, error, fleet, today } = useRecords();
  const pro = usePro();

  const addVessel = () => {
    const gate = canAddAsset(PRO_PLAN, fleet.length, pro.isPro);
    router.push(gate.allowed ? '/vessel-form' : { pathname: '/pro', params: { reason: 'vessels' } });
  };

  const right = (
    <View style={styles.headerRight}>
      <CompassMark size={36} />
      <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );

  return (
    <Screen footer={fleet.length ? <Button icon="add" label="Add vessel" onPress={addVessel} /> : undefined}>
      <ChartHeader
        icon="anchor"
        kicker={`CHART TABLE · ${today}`}
        title="Vessels"
        right={right}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}

      {!loading && fleet.length === 0 ? (
        <EmptyState icon="boat" title="Start with your boat.">
          <Body muted>You set every interval and date; HullLedger counts them. On this device, no account.</Body>
          <Button icon="add" label="Add vessel" onPress={addVessel} />
        </EmptyState>
      ) : null}

      {fleet.map((v) => <VesselPanel key={v.vessel.id} v={v} />)}

      {!pro.isPro && fleet.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one vessel. Pro adds more vessels, reminders, CSV export and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRight: { alignItems: 'flex-end', gap: space.xs },
  footLine: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  panelChevron: { position: 'absolute', right: 0, bottom: 0 },
  panel: { borderWidth: 2, padding: 3, marginBottom: space.l, minHeight: MIN_TARGET },
  panelInner: { borderWidth: StyleSheet.hairlineWidth, padding: space.l },
  panelTop: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, alignItems: 'center' },
  name: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, fontWeight: '700' },
  sub: { fontSize: 14, lineHeight: 19 },
  meter: { alignItems: 'flex-end' },
  meterValue: { ...soundingText, fontSize: 26, fontWeight: '600' },
  panelFoot: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: space.m, paddingTop: space.m, gap: space.xs },
});
