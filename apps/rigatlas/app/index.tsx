import { router } from 'expo-router';
import { Icon } from '@foundry/icons';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { canAddAsset } from '@foundry/pro-access';
import { useReviewAtRest } from '@foundry/review-request';
import { COMPONENT_CODES, COMPONENT_LABELS, gridRef, METER_LABELS, RIG_LABELS, UNIT_LABELS, type Meter } from '../src/domain/rig';
import { headline } from '../src/domain/due';
import { checklistFor, checklistProgress, SEASON_LABELS, SEASONS } from '../src/domain/records';
import { review } from '../src/review';
import { PRO_PLAN, usePro, useRecords } from '../src/state/AppState';
import { AtlasHeader, Banner, Button, EmptyState, IconButton, IndexRow, MeterCard, Screen, SectionLabel, Body } from '../src/ui/components';
import { COMPONENT_ICON, fonts, MIN_TARGET, space, useAtlasTheme } from '../src/ui/theme';

function LegendItem({ value, label, color }: { value: number; label: string; color: string }) {
  const { p } = useAtlasTheme();
  return (
    <View style={styles.legendItem} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.legendValue, { color }]}>{value}</Text>
      <Text style={[styles.legendLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

export default function AtlasPage() {
  const { p } = useAtlasTheme();
  const { loading, error, rigs, rig, components, readings, summaries, meters, checklist, today, selectRig } = useRecords();
  const pro = usePro();
  useReviewAtRest(review);

  const addRig = () => {
    const gate = canAddAsset(PRO_PLAN, rigs.length, pro.isPro);
    router.push(gate.allowed ? '/rig-form' : { pathname: '/pro', params: { reason: 'rigs' } });
  };

  const settings = <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />;

  if (!rig) {
    return (
      <Screen footer={loading ? undefined : <Button icon="add" label="Add rig" onPress={addRig} />}>
        <AtlasHeader icon="truck" kicker={`ROAD ATLAS · ${today}`} title="Your rig atlas" right={settings} />
        {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
        {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : (
          <EmptyState icon="truck" title="Start with one rig.">
            <Body muted>Motorhome, trailer or camper. Kept on this device, no account.</Body>
          </EmptyState>
        )}
      </Screen>
    );
  }

  const own = components.filter((c) => c.rigId === rig.id);
  const refByComponent = new Map(own.map((c, i) => [c.id, gridRef(i)]));
  const overdue = summaries.filter((s) => s.status === 'overdue').length;
  const soon = summaries.filter((s) => s.status === 'soon').length;
  const page = rigs.findIndex((r) => r.id === rig.id) + 1;
  const showEngine = meters.engine !== null || own.some((c) => c.intervalHours !== null && c.hourMeter === 'engine');
  const shownMeters: Meter[] = showEngine ? ['odometer', 'generator', 'engine'] : ['odometer', 'generator'];

  const meterNote = (m: Meter): string => {
    const last = readings.filter((r) => r.rigId === rig.id && r.meter === m).at(-1);
    if (meters[m] === null) return 'No reading yet';
    return last ? `Reading logged ${last.date}` : 'From your latest service entry';
  };

  return (
    <Screen footer={<Button icon={own.length ? 'addCircle' : 'wrench'} label={own.length ? 'Log service' : 'Add component'}
      accessibilityLabel={own.length ? 'Log a service' : 'Add a component'}
      onPress={() => router.push(own.length ? '/service-form' : { pathname: '/component-form', params: { rigId: rig.id } })} />}>
      <AtlasHeader
        kicker={`PAGE ${String(page).padStart(2, '0')} · ${RIG_LABELS[rig.kind].toUpperCase()}`}
        icon="truck"
        title={rig.name}
        note={`Distances in ${UNIT_LABELS[rig.distanceUnit].toLowerCase()}.`}
        right={settings}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} accessibilityLabel="Your rigs">
        {rigs.map((r, i) => {
          const on = r.id === rig.id;
          return (
            <Pressable key={r.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`Page ${i + 1}: ${r.name}`}
              onPress={() => selectRig(r.id)}
              style={[styles.tab, { borderColor: on ? p.ink : p.rule, backgroundColor: on ? p.paper : 'transparent' }]}>
              <Text style={[styles.tabRef, { color: p.muted }]}>{`P${i + 1}`}</Text>
              <Text style={[styles.tabText, { color: p.ink }]} numberOfLines={1}>{r.name}</Text>
            </Pressable>
          );
        })}
        <Pressable accessibilityRole="button" accessibilityLabel={`Add a rig${pro.isPro ? '' : ' (Pro)'}`} onPress={addRig}
          style={[styles.tab, { borderColor: p.accent, borderStyle: 'dashed' }]}>
          <Icon name="add" size={16} color={p.accent} weight="semibold" />
          <Text style={[styles.tabText, { color: p.accent }]}>Rig{pro.isPro ? '' : ' (Pro)'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${rig.name}`}
          onPress={() => router.push({ pathname: '/rig-form', params: { id: rig.id } })} style={styles.tab}>
          <Icon name="edit" size={16} color={p.accent} weight="semibold" />
          <Text style={[styles.tabText, { color: p.accent }]}>Edit</Text>
        </Pressable>
      </ScrollView>

      <SectionLabel>Meters</SectionLabel>
      <View style={styles.meters}>
        {shownMeters.map((m) => (
          <MeterCard key={m} meter={m} label={METER_LABELS[m]} value={meters[m]} unit={m === 'odometer' ? rig.distanceUnit : 'hrs'}
            note={meterNote(m)} onPress={() => router.push({ pathname: '/meter', params: { rigId: rig.id, meter: m } })} />
        ))}
      </View>

      {own.length > 0 ? (
        <View style={[styles.legend, { borderColor: p.ink, backgroundColor: p.statusTint }]}>
          <LegendItem value={own.length} label="components" color={p.ink} />
          <LegendItem value={overdue} label="overdue" color={overdue ? p.overdue : p.muted} />
          <LegendItem value={soon} label="due soon" color={soon ? p.soon : p.muted} />
        </View>
      ) : null}

      <SectionLabel right={<IconButton icon="add" label="Add a component"
        onPress={() => router.push({ pathname: '/component-form', params: { rigId: rig.id } })} />}>Index · first due</SectionLabel>
      {own.length === 0 ? <EmptyState icon="wrench" title="No components yet." /> : null}
      {summaries.map((s) => (
        <IndexRow
          key={s.component.id}
          gridRef={refByComponent.get(s.component.id) ?? '—'}
          code={COMPONENT_CODES[s.component.kind]}
          title={s.component.name}
          kicker={COMPONENT_LABELS[s.component.kind]}
          kindIcon={COMPONENT_ICON[s.component.kind]}
          status={s.status}
          headline={headline(s)}
          onPress={() => router.push({ pathname: '/component/[id]', params: { id: s.component.id } })}
        />
      ))}

      <SectionLabel>Seasonal checklists</SectionLabel>
      <View style={styles.seasons}>
        {SEASONS.map((season) => {
          const { done, total } = checklistProgress(checklistFor(checklist, rig.id, season));
          return (
            <Pressable key={season} accessibilityRole="button"
              accessibilityLabel={`${SEASON_LABELS[season]} checklist, ${total ? `${done} of ${total} done` : 'empty'}`}
              onPress={() => router.push({ pathname: '/checklist', params: { rigId: rig.id, season } })}
              style={({ pressed }) => [styles.season, { borderColor: p.rule, backgroundColor: pressed ? p.statusTint : p.paper }]}>
              <View style={styles.seasonTop}>
                <Icon name={season === 'winterize' ? 'thermometer' : 'sun'} size={20} color={p.accent} weight="semibold" />
                <Text style={[styles.seasonTitle, { color: p.ink }]}>{SEASON_LABELS[season]}</Text>
                <Icon name="chevronRight" size={16} color={p.muted} weight="semibold" />
              </View>
              <Text style={[styles.seasonCount, { color: p.muted }]}>{total ? `${done} / ${total} done` : 'Not set up'}</Text>
            </Pressable>
          );
        })}
      </View>

      {!pro.isPro && rigs.length >= PRO_PLAN.freeAssetLimit ? (
        <Body muted>Free covers one rig. Pro adds more rigs, reminders, export and backup.</Body>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabs: { gap: space.s, paddingBottom: space.xs },
  tab: { minHeight: MIN_TARGET, maxWidth: 220, flexDirection: 'row', alignItems: 'center', gap: space.s, borderWidth: 1.5, borderRadius: 4, paddingHorizontal: space.m },
  tabRef: { fontFamily: fonts.mono, fontSize: 12 },
  tabText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700', flexShrink: 1 },
  meters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  legend: { flexDirection: 'row', borderWidth: 1.5, paddingVertical: space.m, marginTop: space.xl },
  legendItem: { flex: 1, alignItems: 'center' },
  legendValue: { fontFamily: fonts.display, fontSize: 28, fontWeight: '700' },
  legendLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, marginTop: 2, textAlign: 'center' },
  seasons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, marginBottom: space.l },
  season: { flex: 1, minWidth: 150, minHeight: MIN_TARGET + 20, borderWidth: 1, borderRadius: 10, padding: space.m, justifyContent: 'center' },
  seasonTop: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  seasonTitle: { flex: 1, fontFamily: fonts.display, fontSize: 18, fontWeight: '700' },
  seasonCount: { fontFamily: fonts.mono, fontSize: 13, marginTop: 2 },
});
