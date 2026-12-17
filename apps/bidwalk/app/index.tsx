import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { deletedLabel, filterBidEntries, type BidFilter } from '../src/domain/index.ts';
import { useRecords, type BidEntry } from '../src/state/AppState';
import { Button, Choice, EmptyState, IconButton, PageHeader } from '../src/ui/components';
import { BidCard } from '../src/ui/BidCard';
import { ListScreen } from '../src/ui/ListScreen';
import { FirstRun, Recovery } from '../src/ui/Recovery';
import { fonts, MIN_TARGET, space, STATUS_ICON, tabular, useWalkTheme } from '../src/ui/theme';

const BID_FILTERS: readonly BidFilter[] = [
  'all',
  'draft',
  'presented',
  'accepted',
  'declined',
  'void',
  'over',
];
const FILTER_LABELS: Readonly<Record<BidFilter, string>> = {
  all: 'All',
  draft: 'Draft',
  presented: 'Presented',
  accepted: 'Accepted',
  declined: 'Declined',
  void: 'Void',
  over: 'Over allowance',
};
const FILTER_ICONS: Readonly<Record<BidFilter, IconName>> = {
  all: 'list',
  draft: STATUS_ICON.draft,
  presented: STATUS_ICON.presented,
  accepted: STATUS_ICON.accepted,
  declined: STATUS_ICON.declined,
  void: STATUS_ICON.void,
  over: 'warning',
};

type Row =
  | {
      readonly kind: 'bid';
      readonly key: string;
      readonly number: number;
      readonly entry: BidEntry;
    }
  | {
      readonly kind: 'deleted';
      readonly key: string;
      readonly number: number;
      readonly on: string;
    };

/** A skipped number stays visible so a gap in the sequence is never a mystery. */
function DeletedRow({ number, on }: { number: number; on: string }) {
  const { p } = useWalkTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${deletedLabel(number)} on ${on}. The number is not reused.`}
      style={[styles.deleted, { borderColor: p.rule }]}
    >
      <Icon name="void" size={16} color={p.void} />
      <Text
        style={[styles.deletedText, tabular, { color: p.muted }]}
      >{`${deletedLabel(number)} · ${on}`}</Text>
    </View>
  );
}

export default function Home() {
  const { p } = useWalkTheme();
  const { loading, error, entries, tombstones, settings, today, refresh } = useRecords();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<BidFilter>('all');
  const [panelOpen, setPanelOpen] = useState(false);
  const filtered = useMemo(
    () => filterBidEntries(entries, query, filter),
    [entries, query, filter],
  );
  const filtering = filter !== 'all' || query.trim().length > 0;
  const newBid = () => router.push('/bid-form');
  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setPanelOpen(false);
  };
  const rows: Row[] = [
    ...filtered.map((entry): Row => ({
      kind: 'bid',
      key: entry.bid.id,
      number: entry.bid.number,
      entry,
    })),
    ...(filtering
      ? []
      : tombstones.map((t): Row => ({
          kind: 'deleted',
          key: `deleted-${t.number}`,
          number: t.number,
          on: t.deletedOn,
        }))),
  ].sort((a, b) => b.number - a.number);
  const first = !loading && !error && entries.length === 0;

  const header = (
    <View>
      <PageHeader
        icon="home"
        reference={`BIDWALK · ${today}`}
        title="Bids"
        right={
          <View style={styles.headerActions}>
            {entries.length > 0 ? (
              <IconButton
                icon={panelOpen ? 'close' : 'search'}
                label={
                  panelOpen
                    ? 'Close search and filters'
                    : filtering
                      ? 'Search and filter bids, filters active'
                      : 'Search and filter bids'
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
            <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
          </View>
        }
      />
      {error ? <Recovery error={error} refresh={refresh} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading bids" color={p.accent} /> : null}
      {first && !settings.businessName ? <FirstRun refresh={refresh} /> : null}
      {first ? (
        <EmptyState icon="home" title="No bids yet">
          <Button
            icon="add"
            label="New bid"
            accessibilityLabel="Start a new bid"
            onPress={newBid}
          />
        </EmptyState>
      ) : null}
      {!loading && !error && entries.length > 0 && panelOpen ? (
        <View style={[styles.filterPanel, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <View style={[styles.searchRow, { backgroundColor: p.canvas, borderColor: p.rule }]}>
            <Icon name="search" size={20} color={p.muted} />
            <TextInput
              accessibilityLabel="Search bids"
              accessibilityHint="Matches bid number, title, client, address or room name"
              value={query}
              onChangeText={setQuery}
              placeholder="Number, title, client or room"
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
          <Choice<BidFilter>
            label="Show"
            options={BID_FILTERS}
            value={filter}
            onChange={setFilter}
            labels={FILTER_LABELS}
            icons={FILTER_ICONS}
          />
          <View style={styles.filterMeta}>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.filterCount, tabular, { color: p.muted }]}
            >
              {filtering
                ? `Showing ${filtered.length} of ${entries.length} ${entries.length === 1 ? 'bid' : 'bids'}`
                : `${entries.length} ${entries.length === 1 ? 'bid' : 'bids'}`}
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

  return (
    <ListScreen<Row>
      data={rows}
      keyExtractor={(r) => r.key}
      header={header}
      empty={
        entries.length > 0 && filtering ? (
          <EmptyState icon="search" title="No matching bids">
            <Button kind="quiet" icon="close" label="Clear filters" onPress={clearFilters} />
          </EmptyState>
        ) : undefined
      }
      renderItem={(r) =>
        r.kind === 'bid' ? (
          <BidCard
            entry={r.entry}
            onPress={() => router.push({ pathname: '/bid/[id]', params: { id: r.entry.bid.id } })}
          />
        ) : (
          <DeletedRow number={r.number} on={r.on} />
        )
      }
      footer={
        entries.length > 0 ? (
          <Button
            icon="add"
            label="New bid"
            accessibilityLabel="Start a new bid"
            onPress={newBid}
          />
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  filterPanel: {
    borderWidth: 1,
    borderRadius: 16,
    padding: space.m,
    marginBottom: space.l,
    gap: space.s,
  },
  searchRow: {
    minHeight: MIN_TARGET + 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingStart: space.m,
    paddingEnd: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  searchInput: { flex: 1, minHeight: MIN_TARGET, fontSize: 17, fontFamily: fonts.body },
  filterMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
  },
  filterCount: { flex: 1, fontFamily: fonts.body, fontSize: 14 },
  clearFilters: {
    minHeight: MIN_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.s,
  },
  clearText: { fontFamily: fonts.label, fontSize: 14, fontWeight: '700' },
  deleted: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: space.m,
    marginBottom: space.l,
  },
  deletedText: { fontFamily: fonts.body, fontSize: 14 },
});
