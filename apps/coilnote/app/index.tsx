import { useMemo } from 'react';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { EquipmentSummary } from '../src/domain/calc';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, HeaderLink, PanelHeader } from '../src/ui/components';
import { EquipmentRow } from '../src/ui/EquipmentRow';
import { fonts, RADIUS, space, useCoilTheme } from '../src/ui/theme';

type Item = { kind: 'site'; key: string; site: string } | { kind: 'unit'; key: string; summary: EquipmentSummary };

export default function Home() {
  const { p } = useCoilTheme();
  const insets = useSafeAreaInsets();
  const { loading, error, groups, summaries, unit } = useRecords();

  const items = useMemo<Item[]>(() => groups.flatMap((g) => [
    { kind: 'site' as const, key: `site-${g.site}`, site: g.site },
    ...g.items.map((summary) => ({ kind: 'unit' as const, key: summary.equipment.id, summary })),
  ]), [groups]);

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
      {!loading && summaries.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>Add the first unit you service</Text>
          <Body muted>
            Enter the make, model and the targets from the manufacturer once. Then record each visit's six readings and
            CoilNote works out superheat, subcooling and temperature split, showing the working. Everything stays on this
            device, with no account.
          </Body>
        </View>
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
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + space.l, paddingBottom: 140 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => item.kind === 'site' ? (
          <Text accessibilityRole="header" style={[styles.site, { color: p.muted }]}>{item.site.toUpperCase()}</Text>
        ) : (
          <EquipmentRow
            summary={item.summary}
            unit={unit}
            onPress={() => router.push({ pathname: '/equipment/[id]', params: { id: item.summary.equipment.id } })}
          />
        )}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
        {summaries.length > 0 ? <Button label="New check" onPress={() => router.push('/pick-unit')} hint="Choose a unit, then enter its readings" /> : null}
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
  emptyTitle: { fontFamily: fonts.body, fontSize: 22, lineHeight: 28, fontWeight: '800', marginBottom: space.s },
  site: { fontFamily: fonts.body, fontSize: 13, fontWeight: '800', letterSpacing: 1.6, marginTop: space.l, marginBottom: space.s },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
