import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { groupBySite, matchesQuery, type EquipmentSummary } from '../src/domain/calc';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PanelHeader } from '../src/ui/components';
import { EquipmentRow } from '../src/ui/EquipmentRow';
import { fonts, MIN_TARGET, RADIUS, space, tabular, useCoilTheme } from '../src/ui/theme';

type Item =
  | { kind: 'site'; key: string; site: string }
  | { kind: 'unit'; key: string; summary: EquipmentSummary };

export default function Home() {
  const { p } = useCoilTheme();
  const insets = useSafeAreaInsets();
  const { loading, error, groups, summaries, unit } = useRecords();
  const [query, setQuery] = useState('');
  const filtering = query.trim().length > 0;
  const filteredSummaries = useMemo(
    () => (filtering ? summaries.filter((s) => matchesQuery(s.equipment, query)) : summaries),
    [filtering, summaries, query],
  );
  const visibleGroups = useMemo(
    () => (filtering ? groupBySite(filteredSummaries) : groups),
    [filtering, filteredSummaries, groups],
  );

  const items = useMemo<Item[]>(
    () =>
      visibleGroups.flatMap((g) => [
        { kind: 'site' as const, key: `site-${g.site}`, site: g.site },
        ...g.items.map((summary) => ({
          kind: 'unit' as const,
          key: summary.equipment.id,
          summary,
        })),
      ]),
    [visibleGroups],
  );

  const header = (
    <View>
      <PanelHeader
        reference="Service readings"
        title="CoilNote"
        note="Use your gauge's saturation reading and the equipment manufacturer's targets."
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}
      {!loading && !error && summaries.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Add the first unit you service</Text>
          <Body muted>
            Enter the make, model and the targets from the manufacturer once. Then record each
            visit's six readings and CoilNote works out superheat, subcooling and temperature split,
            showing the working. Your records stay on this device, with no account.
          </Body>
        </View>
      ) : null}
      {!loading && !error && summaries.length > 0 ? (
        <>
          <View style={[styles.searchRow, { backgroundColor: p.panel, borderColor: p.rule }]}>
            <TextInput
              accessibilityLabel="Find a unit"
              accessibilityHint="Matches label, site, make, model or serial"
              value={query}
              onChangeText={setQuery}
              placeholder="Find a unit: label, site, make or serial"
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
                style={styles.clear}
              >
                <Text style={[styles.clearText, { color: p.accent }]}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.count, tabular, { color: p.muted }]}
          >
            {filtering
              ? `Showing ${filteredSummaries.length} of ${summaries.length} ${summaries.length === 1 ? 'unit' : 'units'}`
              : `${summaries.length} ${summaries.length === 1 ? 'unit' : 'units'}`}
          </Text>
        </>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList
        data={items}
        keyExtractor={(item) => item.key}
        getItemType={(item) => item.kind}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !loading && !error && summaries.length > 0 && filtering ? (
            <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
              <Text style={[styles.emptyTitle, { color: p.ink }]}>No matching units</Text>
              <Body muted>Try another label, site, make, model or serial.</Body>
              <Button kind="quiet" label="Clear search" onPress={() => setQuery('')} />
            </View>
          ) : null
        }
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: insets.top + space.l,
          paddingBottom: 140 + insets.bottom,
        }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) =>
          item.kind === 'site' ? (
            <Text accessibilityRole="header" style={[styles.site, { color: p.muted }]}>
              {item.site.toUpperCase()}
            </Text>
          ) : (
            <EquipmentRow
              summary={item.summary}
              unit={unit}
              onPress={() =>
                router.push({
                  pathname: '/equipment/[id]',
                  params: { id: item.summary.equipment.id },
                })
              }
            />
          )
        }
      />
      <View
        style={[
          styles.footer,
          {
            paddingBottom: insets.bottom + space.m,
            backgroundColor: p.canvas,
            borderTopColor: p.rule,
          },
        ]}
      >
        {summaries.length > 0 ? (
          <Button
            label="New check"
            onPress={() => router.push('/pick-unit')}
            hint="Choose a unit, then enter its readings"
          />
        ) : null}
        <Button
          kind={summaries.length > 0 ? 'quiet' : 'primary'}
          label={summaries.length > 0 ? 'Add a unit' : 'Add your first unit'}
          onPress={() => router.push('/equipment-form')}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: RADIUS, padding: space.xl, marginBottom: space.l },
  emptyTitle: {
    fontFamily: fonts.body,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '800',
    marginBottom: space.s,
  },
  searchRow: {
    minHeight: MIN_TARGET + 12,
    borderWidth: 1,
    borderRadius: RADIUS,
    paddingStart: space.m,
    paddingEnd: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    marginBottom: space.s,
  },
  searchInput: { flex: 1, minHeight: MIN_TARGET, fontSize: 17 },
  clear: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.s },
  clearText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  count: { fontFamily: fonts.body, fontSize: 14, marginBottom: space.s },
  site: {
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.6,
    marginTop: space.l,
    marginBottom: space.s,
  },
  footer: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: space.m,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
