import { useMemo } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { jobStatus, type Invoice, type Quote } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Screen } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { HomeFigures } from '../src/ui/HomeFigures';
import { JobRow } from '../src/ui/JobRow';
import { TimerBanner } from '../src/ui/TimerBanner';
import { space, useCabTheme } from '../src/ui/theme';

export default function Home() {
  const app = useApp();
  const { p } = useCabTheme();
  const insets = useSafeAreaInsets();
  const { records } = app;
  const customerNames = useMemo(() => new Map(records.customers.map((c) => [c.id, c.name] as const)), [records.customers]);
  const invoiceByQuote = useMemo(() => new Map<string, Invoice>(records.invoices.map((i) => [i.quoteId, i] as const)), [records.invoices]);

  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your records" color={p.accent} /></View>;
  }
  if (app.error) {
    return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  }
  if (!records.settings.setupDone) {
    return <Screen><FirstRun settings={records.settings} onDone={app.refresh} /></Screen>;
  }

  const currency = records.settings.currency;
  const timerQuote = app.timer ? records.quotes.find((q) => q.id === app.timer?.quoteId) : undefined;
  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{records.settings.businessName || 'CabQuote'}</Text>
        <IconButton icon="list" label="Price book" onPress={() => router.push('/price-book')} />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <HomeFigures figures={app.figures} currency={currency} />
      {app.timer ? <TimerBanner timer={app.timer} quote={timerQuote} /> : null}
    </View>
  );
  const renderJob = (q: Quote) => (
    <JobRow
      quote={q}
      customerName={customerNames.get(q.customerId) ?? 'Customer'}
      status={jobStatus(q, invoiceByQuote.get(q.id), records.payments)}
      currency={currency}
      onPress={() => router.push(`/quote/${q.id}`)}
    />
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <FlashList
        data={app.jobs}
        renderItem={({ item }) => renderJob(item)}
        keyExtractor={(q) => q.id}
        ListHeaderComponent={header}
        ListEmptyComponent={(
          <EmptyState icon="receipt" title="No jobs yet">
            <Button icon="add" label="New quote" accessibilityLabel="Start a new quote" onPress={() => router.push('/quote-new')} />
          </EmptyState>
        )}
        extraData={records.payments}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l }}
      />
      {app.jobs.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="New quote" accessibilityLabel="Start a new quote" onPress={() => router.push('/quote-new')} />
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
