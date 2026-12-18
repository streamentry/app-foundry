import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import {
  appealDeadlines,
  CLAIM_STATUSES,
  CLAIM_STATUS_LABELS,
  filterClaims,
  sortClaims,
  type ClaimFilter,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState } from '../src/ui/components';
import { ClaimRow } from '../src/ui/ClaimRow';
import { money } from '../src/ui/format';
import { hapticSelection } from '../src/ui/haptics';
import { microLabel, MIN_TARGET, RADIUS, space, tabular, useUnitTheme } from '../src/ui/theme';

const CLAIM_FILTERS: readonly ClaimFilter[] = ['all', ...CLAIM_STATUSES];
const APPEAL_WINDOW_DAYS = 7;

interface DeadlineRowView {
  readonly key: string;
  readonly icon: 'overdue' | 'clock';
  readonly color: string;
  readonly text: string;
}

export default function Claims() {
  const { home, today, outstanding } = useApp();
  const { p } = useUnitTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ClaimFilter>('all');
  const sorted = useMemo(() => sortClaims(home.claims), [home.claims]);
  const claims = useMemo(() => filterClaims(sorted, query, filter), [sorted, query, filter]);
  const deadlines = useMemo(
    () => appealDeadlines(home.claims, today, APPEAL_WINDOW_DAYS),
    [home.claims, today],
  );
  const deadlineRows: readonly DeadlineRowView[] = [
    deadlines.past > 0
      ? {
          key: 'past',
          icon: 'overdue' as const,
          color: p.denied,
          text:
            deadlines.past === 1
              ? `${deadlines.past} appeal date passed`
              : `${deadlines.past} appeal dates passed`,
        }
      : null,
    deadlines.dueSoon > 0
      ? {
          key: 'soon',
          icon: 'clock' as const,
          color: p.belowThreshold,
          text:
            deadlines.dueSoon === 1
              ? `${deadlines.dueSoon} appeal due within ${APPEAL_WINDOW_DAYS} days`
              : `${deadlines.dueSoon} appeals due within ${APPEAL_WINDOW_DAYS} days`,
        }
      : null,
  ].filter((row): row is DeadlineRowView => row !== null);
  const filtering = filter !== 'all' || query.trim().length > 0;
  const currency = home.settings.currency;
  const add = () => router.push('/claim-form');
  const clearFilters = () => {
    setQuery('');
    setFilter('all');
  };
  const header = (
    <View>
      <View
        accessible
        accessibilityLabel={`Outstanding: ${money(outstanding, currency)}`}
        style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Icon name="money" size={28} color={outstanding > 0 ? p.denied : p.accent} />
        <View style={styles.heroText}>
          <Text style={[microLabel, { color: p.muted }]}>Outstanding</Text>
          <Text
            style={[styles.big, tabular, { color: outstanding > 0 ? p.denied : p.ink }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {money(outstanding, currency)}
          </Text>
        </View>
      </View>
      {deadlineRows.length > 0 ? (
        <View style={styles.deadlines}>
          {deadlineRows.map((row) => (
            <View key={row.key} accessible accessibilityLabel={row.text} style={styles.deadlineRow}>
              <Icon name={row.icon} size={20} color={row.color} />
              <Text style={[styles.deadlineText, { color: row.color }]}>{row.text}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {home.claims.length > 0 ? (
        <>
          <View style={[styles.searchRow, { backgroundColor: p.panel, borderColor: p.rule }]}>
            <Icon name="search" size={20} color={p.muted} />
            <TextInput
              accessibilityLabel="Search claims"
              accessibilityHint="Matches client code, payer, dates, note, amount or status"
              value={query}
              onChangeText={setQuery}
              placeholder="Client, payer, date or note"
              placeholderTextColor={p.muted}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              maxLength={80}
              style={[styles.searchInput, { color: p.ink }]}
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setQuery('')}
                style={styles.searchClear}
              >
                <Icon name="close" size={18} color={p.accent} weight="semibold" />
              </Pressable>
            ) : null}
          </View>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Filter claims by status"
            style={styles.chips}
          >
            {CLAIM_FILTERS.map((f) => {
              const on = filter === f;
              const label = f === 'all' ? 'All' : CLAIM_STATUS_LABELS[f];
              return (
                <Pressable
                  key={f}
                  accessibilityRole="radio"
                  accessibilityLabel={f === 'all' ? 'All statuses' : label}
                  accessibilityState={{ checked: on }}
                  onPress={() => {
                    if (!on) hapticSelection();
                    setFilter(f);
                  }}
                  style={[
                    styles.chip,
                    {
                      borderColor: on ? p.accent : p.rule,
                      backgroundColor: on ? p.accent : p.panel,
                    },
                  ]}
                >
                  {on ? <Icon name="done" size={15} color={p.onAccent} weight="bold" /> : null}
                  <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.metaRow}>
            <Text
              accessibilityLiveRegion="polite"
              style={[styles.count, tabular, { color: p.muted }]}
            >
              {filtering
                ? `Showing ${claims.length} of ${home.claims.length} ${home.claims.length === 1 ? 'claim' : 'claims'}`
                : `${home.claims.length} ${home.claims.length === 1 ? 'claim' : 'claims'}`}
            </Text>
            {filtering ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search and filters"
                onPress={clearFilters}
                style={styles.clear}
              >
                <Icon name="close" size={15} color={p.accent} />
                <Text style={[styles.clearText, { color: p.accent }]}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
  const empty =
    home.claims.length > 0 && filtering ? (
      <EmptyState icon="search" title="No matching claims">
        <Button kind="quiet" icon="close" label="Clear filters" onPress={clearFilters} />
      </EmptyState>
    ) : (
      <EmptyState icon="document" title="No claims tracked">
        <Button
          icon="add"
          label="Add claim"
          accessibilityLabel="Add a claim to track"
          onPress={add}
        />
      </EmptyState>
    );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={claims}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => (
          <ClaimRow
            claim={item}
            currency={currency}
            today={today}
            onPress={() => router.push({ pathname: '/claim/[id]', params: { id: item.id } })}
          />
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: space.l,
          paddingBottom: space.l,
        }}
      />
      {home.claims.length > 0 ? (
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
            label="Add claim"
            accessibilityLabel="Add a claim to track"
            onPress={add}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: {
    borderWidth: 1,
    borderRadius: RADIUS.panel,
    padding: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    marginBottom: space.m,
  },
  heroText: { flex: 1 },
  deadlines: { marginBottom: space.m },
  deadlineRow: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deadlineText: { flex: 1, fontSize: 15, fontWeight: '600' },
  big: { fontSize: 34, lineHeight: 40, fontWeight: '600', textAlign: 'auto' },
  searchRow: {
    minHeight: MIN_TARGET + 6,
    borderWidth: 1,
    borderRadius: RADIUS.chip,
    paddingStart: space.m,
    paddingEnd: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    marginBottom: space.s,
  },
  searchInput: { flex: 1, minHeight: MIN_TARGET, fontSize: 17 },
  searchClear: {
    width: MIN_TARGET,
    height: MIN_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.s },
  chip: {
    minHeight: MIN_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: space.m,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
  },
  chipText: { fontSize: 15, fontWeight: '600' },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
    marginBottom: space.m,
  },
  count: { flex: 1, fontSize: 14 },
  clear: {
    minHeight: MIN_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.s,
  },
  clearText: { fontSize: 14, fontWeight: '700' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
