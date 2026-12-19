import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import {
  filterJobs,
  JOB_STATUS_LABELS,
  jobStatus,
  type Invoice,
  type JobFilter,
  type Quote,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState, IconButton, Screen } from '../src/ui/components';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { Chip } from '../src/ui/fields';
import { FirstRun } from '../src/ui/FirstRun';
import { HomeFigures } from '../src/ui/HomeFigures';
import { JobRow } from '../src/ui/JobRow';
import { TimerBanner } from '../src/ui/TimerBanner';
import { MIN_TARGET, RADIUS, space, tabular, useCabTheme } from '../src/ui/theme';

const JOB_FILTERS: readonly JobFilter[] = [
  'all',
  'draft',
  'sent',
  'accepted',
  'invoiced',
  'partly',
  'paid',
  'declined',
  'void',
];

export default function Home() {
  const app = useApp();
  const { p } = useCabTheme();
  const insets = useSafeAreaInsets();
  const { records } = app;
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<JobFilter>('all');
  const [panelOpen, setPanelOpen] = useState(false);
  const customerNames = useMemo(
    () => new Map(records.customers.map((c) => [c.id, c.name] as const)),
    [records.customers],
  );
  const invoiceByQuote = useMemo(
    () => new Map<string, Invoice>(records.invoices.map((i) => [i.quoteId, i] as const)),
    [records.invoices],
  );
  const filteredJobs = useMemo(
    () =>
      filterJobs(
        app.jobs,
        records.customers,
        records.invoices,
        records.payments,
        query,
        statusFilter,
      ),
    [app.jobs, records.customers, records.invoices, records.payments, query, statusFilter],
  );
  const filtering = statusFilter !== 'all' || query.trim().length > 0;

  if (app.loading) {
    return (
      <View style={[styles.center, { backgroundColor: p.canvas }]}>
        <ActivityIndicator accessibilityLabel="Opening your records" color={p.accent} />
      </View>
    );
  }
  if (app.error) {
    return (
      <Screen>
        <ErrorRecovery message={app.error} onReset={app.refresh} />
      </Screen>
    );
  }
  if (!records.settings.setupDone) {
    return (
      <Screen>
        <FirstRun settings={records.settings} onDone={app.refresh} />
      </Screen>
    );
  }

  const currency = records.settings.currency;
  const timerQuote = app.timer
    ? records.quotes.find((q) => q.id === app.timer?.quoteId)
    : undefined;
  const clearFilters = () => {
    setQuery('');
    setStatusFilter('all');
    setPanelOpen(false);
  };
  const header = (
    <View>
      <View style={styles.titleRow}>
        <Text
          accessibilityRole="header"
          style={[styles.title, { color: p.ink }]}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {records.settings.businessName || 'CabQuote'}
        </Text>
        {app.jobs.length > 0 ? (
          <IconButton
            icon={panelOpen ? 'close' : 'search'}
            label={
              panelOpen
                ? 'Close search and filters'
                : filtering
                  ? 'Search and filter jobs, filters active'
                  : 'Search and filter jobs'
            }
            selected={panelOpen || filtering}
            onPress={() => {
              if (panelOpen) {
                setQuery('');
                setPanelOpen(false);
              } else {
                setPanelOpen(true);
              }
            }}
          />
        ) : null}
        <IconButton icon="list" label="Price book" onPress={() => router.push('/price-book')} />
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <HomeFigures figures={app.figures} currency={currency} />
      {app.timer ? <TimerBanner timer={app.timer} quote={timerQuote} /> : null}
      {app.jobs.length > 0 && panelOpen ? (
        <View style={[styles.filterPanel, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <View style={[styles.searchRow, { backgroundColor: p.canvas, borderColor: p.rule }]}>
            <Icon name="search" size={20} color={p.muted} />
            <TextInput
              accessibilityLabel="Search jobs"
              accessibilityHint="Matches quote number, customer, title, address, phone or email"
              value={query}
              onChangeText={setQuery}
              placeholder="Number, customer, title or address"
              placeholderTextColor={p.muted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              maxLength={80}
              style={[styles.searchInput, { color: p.ink }]}
            />
            {query.length > 0 ? (
              <IconButton
                icon="close"
                label="Clear search"
                well={false}
                onPress={() => setQuery('')}
              />
            ) : null}
          </View>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Filter jobs by status"
            style={styles.chips}
          >
            {JOB_FILTERS.map((f) => (
              <Chip
                key={f}
                label={f === 'all' ? 'All' : JOB_STATUS_LABELS[f]}
                on={statusFilter === f}
                onPress={() => setStatusFilter(f)}
              />
            ))}
          </View>
          <View style={styles.filterMeta}>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.filterCount, tabular, { color: p.muted }]}
            >
              {filtering
                ? `Showing ${filteredJobs.length} of ${app.jobs.length} ${app.jobs.length === 1 ? 'job' : 'jobs'}`
                : `${app.jobs.length} ${app.jobs.length === 1 ? 'job' : 'jobs'}`}
            </Text>
            {filtering ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search and filters"
                onPress={clearFilters}
                style={styles.clearFilters}
              >
                <Icon name="close" size={16} color={p.accent} />
                <Text style={[styles.clearText, { color: p.accent }]}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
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
  const empty =
    app.jobs.length === 0 ? (
      <EmptyState icon="receipt" title="No jobs yet">
        <Button
          icon="add"
          label="New quote"
          accessibilityLabel="Start a new quote"
          onPress={() => router.push('/quote-new')}
        />
      </EmptyState>
    ) : filtering ? (
      <EmptyState icon="search" title="No matching jobs">
        <Button kind="quiet" icon="close" label="Clear filters" onPress={clearFilters} />
      </EmptyState>
    ) : undefined;
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas, paddingTop: insets.top }]}>
      <FlashList
        data={filteredJobs}
        renderItem={({ item }) => renderJob(item)}
        keyExtractor={(q) => q.id}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        extraData={records.payments}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: space.s,
          paddingBottom: space.l,
        }}
      />
      {app.jobs.length > 0 ? (
        <View
          style={[
            styles.footer,
            {
              backgroundColor: p.canvas,
              borderTopColor: p.rule,
              paddingBottom: insets.bottom + space.m,
            },
          ]}
        >
          <Button
            icon="add"
            label="New quote"
            accessibilityLabel="Start a new quote"
            onPress={() => router.push('/quote-new')}
          />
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
  filterPanel: {
    borderWidth: 1,
    borderRadius: RADIUS.panel,
    padding: space.m,
    marginBottom: space.l,
    gap: space.m,
  },
  searchRow: {
    minHeight: MIN_TARGET + 6,
    borderWidth: 1,
    borderRadius: RADIUS.chip,
    paddingStart: space.m,
    paddingEnd: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  searchInput: { flex: 1, minHeight: MIN_TARGET, fontSize: 17 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  filterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
  },
  filterCount: { flex: 1, fontSize: 14 },
  clearFilters: {
    minHeight: MIN_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.s,
  },
  clearText: { fontSize: 14, fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
