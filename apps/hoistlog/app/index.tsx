import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { useReviewAtRest } from '@foundry/review-request';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { review } from '../src/review';
import { useRecords } from '../src/state/AppState';
import type { BuildingSummary } from '../src/domain';
import { BuildingPanel } from '../src/ui/BuildingPanel';
import { Banner, Button, EmptyState, IconButton, PanelHeader, ScreenFooter, SectionLabel } from '../src/ui/components';
import { fonts, space, tabular, useHoistTheme } from '../src/ui/theme';
import { localizeError, t } from '../src/i18n';

function Counter({ value, label, color }: { value: number; label: string; color: string }) {
  const { p } = useHoistTheme();
  return (
    <View style={styles.counter} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.counterValue, tabular, { color }]}>{String(value).padStart(2, '0')}</Text>
      <Text style={[styles.counterLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

function RouteHeader() {
  const { p } = useHoistTheme();
  const { loading, error, route, totals, today, buildings } = useRecords();
  return (
    <View>
      <PanelHeader
        reference={t.route.reference(today)}
        title={t.route.title}
        note={t.route.note}
        right={<IconButton icon="settings" label={t.titles.settings} onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={t.common.recordsNotOpened(localizeError(error, t))} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel={t.common.loadingRecords} color={p.accent} /> : null}
      {!loading && buildings.length === 0 ? (
        <EmptyState icon="business" title={t.route.emptyTitle} hint={t.route.emptyHint} />
      ) : null}
      {route.length > 0 ? (
        <View style={[styles.counters, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Counter value={totals.overdue} label={t.route.overdue} color={totals.overdue ? p.overdue : p.muted} />
          <Counter value={totals.dueMonth} label={t.route.dueThisMonth} color={totals.dueMonth ? p.due : p.muted} />
          <Counter value={totals.openFindings} label={t.route.openFindings} color={totals.openFindings ? p.finding : p.muted} />
        </View>
      ) : null}
      {route.length > 0 ? <SectionLabel>{t.route.buildingsSection}</SectionLabel> : null}
    </View>
  );
}

export default function Route() {
  useReviewAtRest(review);
  const { p } = useHoistTheme();
  const insets = useSafeAreaInsets();
  const { route, today, units } = useRecords();
  const render = ({ item }: { item: BuildingSummary }) => (
    <BuildingPanel summary={item} today={today} onPress={() => router.push({ pathname: '/building/[id]', params: { id: item.building.id } })} />
  );
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList
        data={route}
        renderItem={render}
        keyExtractor={(item) => item.building.id}
        ListHeaderComponent={RouteHeader}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: 150 + insets.bottom }}
      />
      <ScreenFooter
        footer={
          <>
            {units.length > 0 ? <Button label={t.common.logVisit} icon="wrench" onPress={() => router.push('/visit-form')} /> : null}
            <Button
              kind={units.length > 0 ? 'quiet' : 'primary'}
              label={route.length ? t.route.addBuilding : t.route.addFirstBuilding} icon="add"
              onPress={() => router.push('/building-form')}
            />
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  counters: { flexDirection: 'row', borderWidth: 1, borderRadius: 4, paddingVertical: space.l },
  counter: { flex: 1, alignItems: 'center', paddingHorizontal: space.xs },
  counterValue: { fontFamily: fonts.display, fontSize: 34, fontWeight: '800' },
  counterLabel: { fontFamily: fonts.display, fontSize: 12, fontWeight: '700', letterSpacing: 1.1, marginTop: 2, textAlign: 'center' },
});
