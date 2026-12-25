import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  countDeficiencies,
  filterDeficiencies,
  type SeverityFilter,
} from '../src/domain/inspection.ts';
import { SEVERITY_LABELS } from '../src/domain/types.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Button } from '../src/ui/components';
import { hapticSelection } from '../src/ui/haptics';
import { DeficiencyRow } from '../src/ui/Rows';
import { fonts, MIN_TARGET, RADIUS, space, tabular, useFlareTheme } from '../src/ui/theme';

const FILTERS: readonly SeverityFilter[] = ['all', 'critical', 'major', 'minor'];
const filterLabel = (filter: SeverityFilter) =>
  filter === 'all' ? 'All' : SEVERITY_LABELS[filter];
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function Deficiencies() {
  const { p } = useFlareTheme();
  const insets = useSafeAreaInsets();
  const { loading, error, openDeficiencies, sites, refresh } = useRecords();
  const names = new Map(sites.map((s) => [s.id, s.name]));
  const [filter, setFilter] = useState<SeverityFilter>('all');
  const counts = useMemo(() => countDeficiencies(openDeficiencies), [openDeficiencies]);
  const shown = useMemo(
    () => filterDeficiencies(openDeficiencies, filter),
    [openDeficiencies, filter],
  );
  const filtered = filter !== 'all';

  const choose = (key: SeverityFilter) => {
    if (key === filter && key !== 'all') {
      hapticSelection();
      setFilter('all');
      return;
    }
    if (key !== filter) {
      hapticSelection();
      setFilter(key);
    }
  };

  const header =
    openDeficiencies.length > 0 ? (
      <View style={styles.header}>
        <View style={styles.filters}>
          {FILTERS.map((key) => {
            const on = key === filter;
            const disabled = counts[key] === 0 && !on;
            const label = filterLabel(key);
            const count = counts[key];
            const action = on
              ? key === 'all'
                ? ' Showing all severities.'
                : ` Showing only ${label.toLowerCase()}. Tap to show all.`
              : disabled
                ? ''
                : key === 'all'
                  ? ' Tap to show all severities.'
                  : ` Tap to show only ${label.toLowerCase()}.`;
            return (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityLabel={`${label}, ${plural(count, 'open deficiency', 'open deficiencies')}.${action}`}
                accessibilityState={{ selected: on, disabled }}
                disabled={disabled}
                onPress={() => choose(key)}
                style={({ pressed }) => [
                  styles.filter,
                  {
                    borderColor: on ? p.accent : p.rule,
                    backgroundColor: on ? p.accent : p.panel,
                    opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.filterLabel, tabular, { color: on ? p.onAccent : p.ink }]}>
                  {label}
                </Text>
                <Text style={[styles.filterCount, tabular, { color: on ? p.onAccent : p.muted }]}>
                  {count}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.showing, tabular, { color: p.muted }]}
        >
          {filtered
            ? `Showing ${shown.length} of ${openDeficiencies.length} open`
            : plural(openDeficiencies.length, 'open deficiency', 'open deficiencies')}
        </Text>
      </View>
    ) : null;

  const empty = loading ? null : filtered ? (
    <View style={[styles.empty, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Text
        style={[styles.emptyKicker, { color: p.muted }]}
      >{`${filterLabel(filter).toUpperCase()} FILTER`}</Text>
      <Text
        style={[styles.emptyTitle, { color: p.ink }]}
      >{`No ${filterLabel(filter).toLowerCase()} deficiencies`}</Text>
      <Text style={[styles.emptyText, { color: p.muted }]}>Other severities are still open.</Text>
      <Button
        kind="quiet"
        label="Show all"
        onPress={() => {
          hapticSelection();
          setFilter('all');
        }}
      />
    </View>
  ) : (
    <View style={[styles.empty, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Text style={[styles.emptyKicker, { color: p.muted }]}>NOTHING OPEN</Text>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>No open deficiencies</Text>
      <Text style={[styles.emptyText, { color: p.muted }]}>
        Findings stay here until you mark them corrected.
      </Text>
      <Button kind="quiet" label="Back to home" onPress={() => router.back()} />
    </View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={shown}
        keyExtractor={(d) => d.id}
        ListHeaderComponent={
          <View>
            {error ? (
              <Banner
                tone="error"
                text={`Records could not be opened: ${error}`}
                action={{ label: 'Retry', onPress: () => void refresh() }}
              />
            ) : null}
            {header}
          </View>
        }
        ListEmptyComponent={empty}
        renderItem={({ item }) => (
          <DeficiencyRow
            deficiency={item}
            siteName={names.get(item.siteId)}
            onPress={() => router.push({ pathname: '/deficiency/[id]', params: { id: item.id } })}
          />
        )}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: space.l,
          paddingBottom: 40 + insets.bottom,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { marginBottom: space.m },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  filter: {
    minHeight: MIN_TARGET,
    minWidth: 72,
    flexGrow: 1,
    flexBasis: 72,
    borderWidth: 1.5,
    borderRadius: RADIUS,
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: space.s,
  },
  filterLabel: { fontFamily: fonts.display, fontSize: 16, fontWeight: '700', letterSpacing: 0.8 },
  filterCount: { fontSize: 15, fontWeight: '700' },
  showing: { fontSize: 14, lineHeight: 20, marginTop: space.s },
  empty: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: RADIUS,
    padding: space.xl,
    marginTop: space.s,
  },
  emptyKicker: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1.4 },
  emptyTitle: { fontSize: 22, lineHeight: 28, fontWeight: '800', marginTop: space.xs },
  emptyText: { fontSize: 15, lineHeight: 22, marginTop: space.xs, marginBottom: space.s },
});
