import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRecords } from '../src/state/AppState';
import type { BuildingSummary } from '../src/domain';
import { BuildingPanel } from '../src/ui/BuildingPanel';
import { Banner, Body, Button, HeaderLink, PanelHeader, ScreenFooter, SectionLabel } from '../src/ui/components';
import { EmptyPanel } from '../src/ui/controls';
import { fonts, space, tabular, useHoistTheme } from '../src/ui/theme';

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
        reference={`HOISTLOG · ${today}`}
        title="This month's route"
        note="Units with overdue or due tasks, and findings still open, from the dates you enter."
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}
      {!loading && buildings.length === 0 ? (
        <EmptyPanel title="Add your first building.">
          <Body muted>
            Add a building, then its elevators and escalators, then the recurring tasks for each unit from your own
            template list. HoistLog shows what is overdue or due this month, and keeps findings open until you close
            them. Your records stay on this device. No account.
          </Body>
        </EmptyPanel>
      ) : null}
      {route.length > 0 ? (
        <View style={[styles.counters, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Counter value={totals.overdue} label="overdue" color={totals.overdue ? p.overdue : p.muted} />
          <Counter value={totals.dueMonth} label="due this month" color={totals.dueMonth ? p.due : p.muted} />
          <Counter value={totals.openFindings} label="open findings" color={totals.openFindings ? p.finding : p.muted} />
        </View>
      ) : null}
      {route.length > 0 ? <SectionLabel>Buildings, most urgent first</SectionLabel> : null}
    </View>
  );
}

export default function Route() {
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
            {units.length > 0 ? <Button label="Log visit" onPress={() => router.push('/visit-form')} /> : null}
            <Button
              kind={units.length > 0 ? 'quiet' : 'primary'}
              label={route.length ? 'Add a building' : 'Add your first building'}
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
