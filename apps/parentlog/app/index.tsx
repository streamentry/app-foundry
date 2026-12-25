import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { addDays, filterEntries, handoverSummary, weekCells, withDayHeadings, type TimelineFilter, type TimelineItem } from '../src/domain/index.ts';
import { demoScreen } from '../src/demo';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Screen } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { BalanceRow } from '../src/ui/timeline/BalanceRow';
import { FilterBar } from '../src/ui/timeline/FilterBar';
import { DayHeading, TimelineRow } from '../src/ui/timeline/TimelineRow';
import { SummaryLine } from '../src/ui/timeline/SummaryLine';
import { WeekStrip } from '../src/ui/timeline/WeekStrip';
import { space, useLogTheme } from '../src/ui/theme';

const openLog = () => router.push('/log');

export default function Home() {
  const app = useApp();
  const { p } = useLogTheme();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [day, setDay] = useState<string | null>(null);
  const [weeksBack, setWeeksBack] = useState(0);
  const { records, entries } = app;
  const items = useMemo<TimelineItem[]>(() => withDayHeadings(filterEntries(entries, filter, day)), [entries, filter, day]);
  const cells = useMemo(() => weekCells(records.entries, app.today, weeksBack), [records.entries, app.today, weeksBack]);
  const summary = useMemo(() => handoverSummary(records.entries, addDays(app.today, -29), app.today), [records.entries, app.today]);
  // Store screenshots only: a demo build opened with -ParentlogDemoScreen goes to that screen once, after loading.
  const demoOpened = useRef(false);
  useEffect(() => {
    if (app.loading || demoOpened.current) return;
    demoOpened.current = true;
    const route = demoScreen();
    if (route) router.push(route);
  }, [app.loading]);

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your log" color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!records.settings.setupDone) return <Screen><FirstRun settings={records.settings} sep={app.sep} onDone={app.refresh} /></Screen>;

  const { settings } = records;
  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>ParentLog</Text>
        <IconButton icon="share" label="Share a report" onPress={() => router.push('/report')} />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <WeekStrip cells={cells} selected={day} onSelect={setDay} weeksBack={weeksBack} onWeeksBack={(n) => { setWeeksBack(n); setDay(null); }} />
      <SummaryLine summary={summary} onPress={() => { setFilter('late'); setDay(null); }} />
      <BalanceRow balance={app.balance} currency={settings.currency} otherLabel={settings.otherParentLabel} />
      {entries.length > 0 ? <FilterBar value={filter} onChange={setFilter} /> : null}
    </View>
  );
  const empty = entries.length === 0 ? (
    <EmptyState icon="history" title="Nothing logged yet">
      <Button icon="add" label="Log" accessibilityLabel="Log a handover, incident, expense or note" onPress={openLog} />
    </EmptyState>
  ) : (
    <EmptyState icon="filter" title="Nothing matches">
      <Button kind="quiet" icon="list" label="Show all" accessibilityLabel="Clear the filter and show every entry" onPress={() => { setFilter('all'); setDay(null); }} />
    </EmptyState>
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <FlashList
        data={items}
        keyExtractor={(item) => (item.type === 'day' ? `day-${item.key}` : item.entry.id)}
        getItemType={(item) => item.type}
        renderItem={({ item }) => (item.type === 'day'
          ? <DayHeading dayKey={item.key} />
          : <TimelineRow entry={item.entry} settings={settings} fresh={item.entry.id === app.freshId} onPress={() => router.push({ pathname: '/entry/[id]', params: { id: item.entry.id } })} />)}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {entries.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Log" accessibilityLabel="Log a handover, incident, expense or note" onPress={openLog} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  title: { flex: 1, fontSize: 28, fontWeight: '600' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
