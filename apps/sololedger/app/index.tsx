import { useEffect, useRef } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { shiftQuarter, type TapeItem } from '../src/domain/index.ts';
import { demoScreen } from '../src/demo';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Screen } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { QuarterHeader } from '../src/ui/QuarterHeader';
import { TapeRow } from '../src/ui/TapeRow';
import { TearRow } from '../src/ui/TearRow';
import { space, useLedgerTheme } from '../src/ui/theme';

const openEntry = (id: string): void => router.push(`/entry/${id}`);
const openQuarter = (start: string): void => router.push({ pathname: '/quarter', params: { start } });
const addEntry = (): void => router.push('/entry-form');

export default function Home() {
  const app = useApp();
  const { p } = useLedgerTheme();
  const insets = useSafeAreaInsets();
  const { records } = app;
  // Store screenshots only: a demo build opened with -DemoRoute goes to that screen once, after loading.
  const demoOpened = useRef(false);
  useEffect(() => {
    if (app.loading || demoOpened.current) return;
    demoOpened.current = true;
    const route = demoScreen({ current: app.currentStart, previous: shiftQuarter(app.currentStart, -1) });
    if (route) router.push(route);
  }, [app.loading, app.currentStart]);

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your records" color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!records.settings.setupDone) return <Screen><FirstRun settings={records.settings} onDone={app.refresh} /></Screen>;

  const { currency, fiscalStartMonth, businessName } = records.settings;
  const renderItem = ({ item }: { item: TapeItem }) => item.type === 'tear' ? (
    <TearRow start={item.start} fiscalStartMonth={fiscalStartMonth} totals={item.totals} closed={item.closed} currency={currency} onPress={openQuarter} />
  ) : (
    <TapeRow entry={item.entry} balanceMinor={item.balanceMinor} currency={currency} fresh={app.freshId === item.entry.id} onPress={openEntry} />
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{businessName || 'SoloLedger'}</Text>
        <IconButton icon="calendar" label="Quarters" onPress={() => openQuarter(app.currentStart)} />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <QuarterHeader
        start={app.currentStart}
        fiscalStartMonth={fiscalStartMonth}
        totals={app.currentTotals}
        events={records.quarterEvents}
        currency={currency}
        onPress={() => openQuarter(app.currentStart)}
      />
      <FlashList
        data={app.tape}
        renderItem={renderItem}
        keyExtractor={(item) => item.key}
        getItemType={(item) => item.type}
        extraData={app.freshId}
        maintainVisibleContentPosition={{ startRenderingFromBottom: true, autoscrollToBottomThreshold: 0.2 }}
        ListEmptyComponent={(
          <View style={styles.empty}>
            <EmptyState icon="receipt" title="No entries yet">
              <Button icon="addCircle" label="Add entry" accessibilityLabel="Add your first entry" onPress={addEntry} />
            </EmptyState>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: space.s }}
      />
      {app.tape.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="addCircle" label="Add entry" accessibilityLabel="Add an entry to the tape" onPress={addEntry} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: 20, paddingBottom: space.s },
  title: { flex: 1, fontSize: 26, fontWeight: '700' },
  empty: { paddingHorizontal: 20, paddingTop: space.l },
  footer: { paddingHorizontal: 20, paddingTop: space.s, borderTopWidth: StyleSheet.hairlineWidth },
});
