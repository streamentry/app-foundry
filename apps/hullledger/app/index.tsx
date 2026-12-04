import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { canAddAsset } from '@foundry/pro-access';
import { formatHours, plural, VESSEL_LABELS, type VesselSummary } from '../src/domain';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { ChartHeader, CompassMark, StatusTag } from '../src/ui/chart';
import { Banner, Body, Button, Screen, TextAction } from '../src/ui/components';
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
      accessibilityLabel={`${v.vessel.name}, ${subtitle}. ${tag.word.toLowerCase()}. Engine hours ${meter}, ${meterNote}. ${tracked}. ${prep}.`}
      accessibilityHint="Opens this vessel's ledger"
      onPress={() => router.push({ pathname: '/vessel/[id]', params: { id: v.vessel.id } })}
      style={({ pressed }) => [styles.panel, { borderColor: p.ink, backgroundColor: pressed ? p.depth : p.paper }]}
    >
      <View style={[styles.panelInner, { borderColor: p.ink }]}>
        <View style={styles.panelTop}>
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
          <Text style={[styles.sub, { color: p.muted }]}>{tracked}</Text>
          <Text style={[styles.sub, { color: p.muted }]}>{prep}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function Fleet() {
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
      <TextAction label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );

  return (
    <Screen footer={<Button label={fleet.length ? 'Add a vessel' : 'Add your vessel'} onPress={addVessel} />}>
      <ChartHeader
        kicker={`CHART TABLE · ${today}`}
        title="Vessels"
        note="Service by months or engine hours, equipment expiry dates, and your launch-prep list."
        right={right}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}

      {!loading && fleet.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.ink }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Start with your boat.</Text>
          <Body muted>
            Add the vessel, note the hour meter, then set the service items and equipment dates you keep track of —
            oil, impeller, anodes, flares, extinguisher. You choose every interval and date; HullLedger counts them.
          </Body>
          <Body muted>Records stay on this device. No account.</Body>
        </View>
      ) : null}

      {fleet.map((v) => <VesselPanel key={v.vessel.id} v={v} />)}

      {!pro.isPro && fleet.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one vessel with unlimited items and logs. Pro adds more vessels, reminders, CSV export and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerRight: { alignItems: 'flex-end', gap: space.xs },
  empty: { borderWidth: 1, borderStyle: 'dashed', padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.title, fontSize: 24, fontWeight: '700', marginBottom: space.s },
  panel: { borderWidth: 2, padding: 3, marginBottom: space.l, minHeight: MIN_TARGET },
  panelInner: { borderWidth: StyleSheet.hairlineWidth, padding: space.l },
  panelTop: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, alignItems: 'flex-start' },
  name: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, fontWeight: '700' },
  sub: { fontSize: 14, lineHeight: 19 },
  meter: { alignItems: 'flex-end' },
  meterValue: { ...soundingText, fontSize: 26, fontWeight: '600' },
  panelFoot: { borderTopWidth: StyleSheet.hairlineWidth, marginTop: space.m, paddingTop: space.m, gap: space.xs },
});
