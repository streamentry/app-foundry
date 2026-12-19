import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import {
  filterSummaries,
  formatNumberRanges,
  type Summary,
  type SummaryFilter,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Button, EmptyState, IconButton, PageHeader, SectionLabel } from '../src/ui/components';
import { ListScreen } from '../src/ui/ListScreen';
import { Recovery } from '../src/ui/Recovery';
import { VehicleCard } from '../src/ui/VehicleCard';
import { fonts, MIN_TARGET, space, tabular, useLiftTheme } from '../src/ui/theme';

function Board({
  open,
  awaiting,
  filter,
  onFilter,
}: {
  open: number;
  awaiting: number;
  filter: SummaryFilter;
  onFilter: (filter: SummaryFilter) => void;
}) {
  const { p } = useLiftTheme();
  const cell = (
    kind: 'open' | 'awaiting',
    count: number,
    label: string,
    spoken: string,
    icon: IconName,
    color: string,
  ) => {
    const active = filter === kind;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${spoken}: ${count}. ${active ? 'Selected, showing these vehicles' : 'Not selected'}`}
        accessibilityHint={active ? 'Shows all vehicles' : 'Filters the list to these vehicles'}
        accessibilityState={{ selected: active }}
        onPress={() => onFilter(active ? 'all' : kind)}
        style={({ pressed }) => [
          styles.boardCell,
          active && { backgroundColor: p.well, borderRadius: 10 },
          pressed && { opacity: 0.75 },
        ]}
      >
        <Icon name={icon} size={26} color={color} weight="semibold" />
        <Text
          style={[
            styles.boardValue,
            tabular,
            { color: kind === 'awaiting' && count > 0 ? p.watch : p.ink },
          ]}
        >
          {count}
        </Text>
        <View style={styles.boardWord}>
          {active ? <Icon name="done" size={13} color={p.accent} weight="bold" /> : null}
          <Text style={[styles.boardLabel, { color: active ? p.accent : p.muted }]}>{label}</Text>
        </View>
      </Pressable>
    );
  };
  return (
    <View style={[styles.board, { backgroundColor: p.panel, borderColor: p.rule }]}>
      {cell('open', open, 'OPEN', 'Open inspections', 'travel', p.accent)}
      <View style={[styles.divider, { backgroundColor: p.rule }]} />
      {cell(
        'awaiting',
        awaiting,
        'AWAITING DECISION',
        'Lines awaiting a decision',
        'soon',
        awaiting > 0 ? p.watch : p.muted,
      )}
    </View>
  );
}

function SetupCard() {
  const { p } = useLiftTheme();
  return (
    <View style={[styles.setup, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.setupRow}>
        <Icon name="settings" size={22} color={p.accent} />
        <Text style={[styles.setupTitle, { color: p.ink }]}>Set your shop rate</Text>
      </View>
      <Button
        kind="quiet"
        icon="wrench"
        label="Set up shop"
        accessibilityLabel="Set your shop name and labor rate"
        onPress={() => router.push({ pathname: '/rates', params: { first: '1' } })}
      />
    </View>
  );
}

export default function Home() {
  const { p } = useLiftTheme();
  const { loading, error, summaries, settings, skipped, today, refresh } = useRecords();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SummaryFilter>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const rows = useMemo(() => filterSummaries(summaries, query, filter), [summaries, query, filter]);
  const filtering = filter !== 'all' || query.trim().length > 0;
  const newInspection = () => router.push('/vehicle-form');
  const open = summaries.filter((s) => s.inspection.status === 'open').length;
  const awaiting = summaries.reduce((n, s) => n + s.awaiting, 0);
  const clearFilters = () => {
    setQuery('');
    setFilter('all');
    setSearchOpen(false);
  };

  const header = (
    <View>
      <PageHeader
        eyebrow={`LIFTSHEET  ·  ${today}`}
        title="Vehicles"
        right={
          <View style={styles.headerActions}>
            {summaries.length > 0 ? (
              <IconButton
                icon={searchOpen ? 'close' : 'search'}
                label={searchOpen ? 'Close search' : 'Search vehicles'}
                selected={searchOpen}
                onPress={() => {
                  if (searchOpen) {
                    setQuery('');
                    setSearchOpen(false);
                  } else {
                    setSearchOpen(true);
                  }
                }}
              />
            ) : null}
            <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
          </View>
        }
      />
      {error ? <Recovery error={error} refresh={refresh} /> : null}
      {loading ? (
        <ActivityIndicator accessibilityLabel="Loading inspections" color={p.accent} />
      ) : null}
      {!loading && !error && !settings.onboarded ? <SetupCard /> : null}
      {!loading && !error && summaries.length === 0 ? (
        <EmptyState icon="travel" title="No inspections yet" />
      ) : null}
      {summaries.length > 0 ? (
        <Board open={open} awaiting={awaiting} filter={filter} onFilter={setFilter} />
      ) : null}
      {!loading && !error && summaries.length > 0 && searchOpen ? (
        <View style={[styles.searchRow, { backgroundColor: p.panel, borderColor: p.rule }]}>
          <Icon name="search" size={19} color={p.muted} />
          <TextInput
            accessibilityLabel="Search vehicles"
            accessibilityHint="Matches number, vehicle, plate, VIN, customer or phone"
            value={query}
            onChangeText={setQuery}
            placeholder="Number, plate, customer or VIN"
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
      ) : null}
      {summaries.length > 0 ? (
        <SectionLabel
          icon="list"
          right={
            filtering ? (
              <Text
                accessibilityLiveRegion="polite"
                style={[styles.filterCount, tabular, { color: p.muted }]}
              >{`${rows.length} of ${summaries.length}`}</Text>
            ) : undefined
          }
        >
          Inspections
        </SectionLabel>
      ) : null}
    </View>
  );

  const listFooter =
    skipped.length > 0 ? (
      <Text
        style={[styles.skipped, { color: p.muted }]}
      >{`Skipped numbers (deleted or not saved): ${formatNumberRanges(skipped.length > 200 ? skipped.slice(-200) : skipped)}`}</Text>
    ) : undefined;
  const empty =
    summaries.length > 0 ? (
      <EmptyState icon="search" title="No matching vehicles">
        <Button kind="quiet" icon="close" label="Clear filters" onPress={clearFilters} />
      </EmptyState>
    ) : undefined;

  return (
    <ListScreen<Summary>
      data={rows}
      keyExtractor={(s) => s.inspection.id}
      header={header}
      empty={empty}
      listFooter={listFooter}
      renderItem={(s) => (
        <VehicleCard
          summary={s}
          onPress={() =>
            router.push({ pathname: '/inspection/[id]', params: { id: s.inspection.id } })
          }
        />
      )}
      footer={
        <Button
          icon="add"
          label="New inspection"
          onPress={newInspection}
          disabled={Boolean(error)}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  board: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: space.m,
    marginBottom: space.s,
  },
  boardCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: space.s,
    paddingVertical: space.xs,
  },
  boardValue: { fontFamily: fonts.heading, fontSize: 34, lineHeight: 40, fontWeight: '800' },
  boardWord: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 2 },
  boardLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.1,
    textAlign: 'center',
  },
  divider: { width: StyleSheet.hairlineWidth },
  searchRow: {
    minHeight: MIN_TARGET + 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingStart: space.m,
    paddingEnd: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    marginTop: space.m,
    marginBottom: space.s,
  },
  searchInput: { flex: 1, minHeight: MIN_TARGET, fontFamily: fonts.body, fontSize: 17 },
  filterCount: { fontFamily: fonts.body, fontSize: 14, fontWeight: '600' },
  setup: { borderWidth: 1, borderRadius: 14, padding: space.l, marginBottom: space.l },
  setupRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  setupTitle: { fontFamily: fonts.heading, fontSize: 18, fontWeight: '800', flex: 1 },
  skipped: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.m },
});
