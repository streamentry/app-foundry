import { useEffect, useMemo, useRef, useState } from 'react';
import { router, type Href } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { billsAtStation, earliestUnfinished, nearestDate, STATION_LABELS, stationCounts, type Station } from '../src/domain/index.ts';
import { demoRoute, demoStation } from '../src/demo';
import { useApp } from '../src/state/AppState';
import { BillRow } from '../src/ui/BillRow';
import { Button, EmptyState, IconButton, Screen, SectionLabel } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { NextDateLine } from '../src/ui/NextDateLine';
import { StageStrip } from '../src/ui/StageStrip';
import { space, useLedgerTheme } from '../src/ui/theme';

export default function Home() {
  const app = useApp();
  const { p } = useLedgerTheme();
  const insets = useSafeAreaInsets();
  const { records, today } = app;
  const [picked, setPicked] = useState<Station | null>(demoStation);
  const demoOpened = useRef(false);
  const counts = useMemo(() => stationCounts(records.bills), [records.bills]);
  const station = picked ?? earliestUnfinished(records.bills);
  const shown = useMemo(() => billsAtStation(records.bills, station), [records.bills, station]);
  const nearest = useMemo(() => nearestDate(records.bills, today), [records.bills, today]);
  const people = useMemo(() => new Map(records.recipients.map((r) => [r.id, r.name] as const)), [records.recipients]);

  const ready = !app.loading && !app.error && records.settings.setupDone;
  useEffect(() => {
    const route = demoRoute();
    if (!ready || !route || demoOpened.current) return;
    demoOpened.current = true;
    router.push(route as Href);
  }, [ready]);

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your records" color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!records.settings.setupDone) return <Screen><FirstRun onDone={app.refresh} /></Screen>;

  const currency = records.settings.currency;
  const nearestBill = nearest ? records.bills.find((b) => b.id === nearest.billId) : undefined;
  const add = () => router.push('/bill-form');
  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>CareLedger</Text>
        <IconButton icon="money" label="Care expenses" onPress={() => router.push('/expenses')} />
        <IconButton icon="done" label="Tasks" onPress={() => router.push('/tasks')} />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <StageStrip counts={counts} selected={station} onSelect={setPicked} />
      {nearest && nearestBill ? <NextDateLine nearest={nearest} bill={nearestBill} /> : null}
      {records.bills.length > 0 ? <SectionLabel icon="list">{station < 3 ? `Next up: ${STATION_LABELS[station]}` : STATION_LABELS[station]}</SectionLabel> : null}
    </View>
  );
  const empty = records.bills.length === 0
    ? (
      <EmptyState icon="receipt" title="No bills yet">
        <Button icon="add" label="Add bill" accessibilityLabel="Add a bill" onPress={add} />
      </EmptyState>
    )
    : <EmptyState icon="empty" title={`Nothing at ${STATION_LABELS[station]}`} />;

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <FlashList
        data={shown}
        renderItem={({ item }) => (
          <BillRow bill={item} person={item.recipientId ? people.get(item.recipientId) ?? '' : ''} currency={currency} today={today} onPress={() => router.push(`/bill/${item.id}`)} />
        )}
        keyExtractor={(b) => b.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        extraData={today}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {records.bills.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add bill" accessibilityLabel="Add a bill" onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  title: { flex: 1, fontSize: 28, fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
