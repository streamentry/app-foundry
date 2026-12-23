import { useMemo } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { placesUsed, roomFrom, sortTrips, type Trip } from '../src/domain/index.ts';
import { useDemoRoute } from '../src/demo';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Screen, SectionLabel } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { NavTiles } from '../src/ui/NavTiles';
import { RuleGauge } from '../src/ui/RuleGauge';
import { serif, space, useBorderTheme, RADIUS } from '../src/ui/theme';
import { TripRow } from '../src/ui/TripRow';
import { YearSection } from '../src/ui/YearSection';

const LATEST = 5;

function NoRules() {
  const { p } = useBorderTheme();
  return (
    <View style={[styles.noRules, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <View style={styles.noRulesRow}>
        <Icon name="gauge" size={28} color={p.accent} />
        <Text accessibilityRole="header" style={[styles.noRulesTitle, { color: p.ink }]}>No rules set</Text>
      </View>
      <Button kind="quiet" icon="add" label="Add rule" accessibilityLabel="Add a rule to count against" onPress={() => router.push('/rule-form')} />
    </View>
  );
}

export default function Home() {
  const app = useApp();
  const { p } = useBorderTheme();
  const insets = useSafeAreaInsets();
  const { records, today } = app;
  const latest = useMemo(() => sortTrips(records.trips).slice(0, LATEST), [records.trips]);
  const order = useMemo(() => placesUsed(records.trips), [records.trips]);
  const rooms = useMemo(
    () => new Map(records.rules.map((r) => [r.id, roomFrom(r, records.trips, today, today)])),
    [records.rules, records.trips, today],
  );
  useDemoRoute(!app.loading && records.settings.setupDone);

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your records" color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!records.settings.setupDone) return <Screen><FirstRun settings={records.settings} onDone={app.refresh} /></Screen>;

  const addTrip = () => router.push('/trip-form');
  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[serif, styles.title, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>BorderBook</Text>
        <IconButton icon="share" label="Share year summary" onPress={() => router.push('/summary')} />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {app.summaries.length === 0 ? <NoRules /> : app.summaries.map((s) => (
        <RuleGauge key={s.rule.id} summary={s} room={rooms.get(s.rule.id)} today={today} onPress={() => router.push({ pathname: '/rule-form', params: { id: s.rule.id } })} />
      ))}
      <YearSection trips={records.trips} today={today} />
      <NavTiles
        tiles={[
          { icon: 'history', label: 'Trips', hint: 'Lists every trip', onPress: () => router.push('/trips') },
          { icon: 'calendar', label: 'Plan', hint: 'Preview a planned trip against your rules', onPress: () => router.push('/plan') },
          { icon: 'money', label: 'Balances', hint: 'Foreign balances and your threshold', onPress: () => router.push('/balances') },
        ]}
      />
      {latest.length > 0 ? <SectionLabel icon="history">Latest trips</SectionLabel> : null}
    </View>
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <FlashList
        data={latest}
        renderItem={({ item }: { item: Trip }) => (
          <TripRow trip={item} today={today} order={order} onPress={() => router.push({ pathname: '/trip-form', params: { id: item.id } })} />
        )}
        keyExtractor={(t) => t.id}
        ListHeaderComponent={header}
        ListEmptyComponent={(
          <EmptyState icon="travel" title="No trips yet">
            <Button icon="add" label="Add trip" accessibilityLabel="Add a trip" onPress={addTrip} />
          </EmptyState>
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {latest.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add trip" accessibilityLabel="Add a trip" onPress={addTrip} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  title: { flex: 1, fontSize: 30, fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  noRules: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, marginBottom: space.l, gap: space.s },
  noRulesRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  noRulesTitle: { flex: 1, fontSize: 20, fontWeight: '700' },
});
