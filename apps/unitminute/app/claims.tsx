import { useMemo } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { sortClaims } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Button, EmptyState } from '../src/ui/components';
import { ClaimRow } from '../src/ui/ClaimRow';
import { money } from '../src/ui/format';
import { microLabel, RADIUS, space, tabular, useUnitTheme } from '../src/ui/theme';

export default function Claims() {
  const { home, today, outstanding } = useApp();
  const { p } = useUnitTheme();
  const insets = useSafeAreaInsets();
  const claims = useMemo(() => sortClaims(home.claims), [home.claims]);
  const currency = home.settings.currency;
  const add = () => router.push('/claim-form');
  const header = (
    <View accessible accessibilityLabel={`Outstanding: ${money(outstanding, currency)}`} style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Icon name="money" size={28} color={outstanding > 0 ? p.denied : p.accent} />
      <View style={styles.heroText}>
        <Text style={[microLabel, { color: p.muted }]}>Outstanding</Text>
        <Text style={[styles.big, tabular, { color: outstanding > 0 ? p.denied : p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{money(outstanding, currency)}</Text>
      </View>
    </View>
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={claims}
        keyExtractor={(c) => c.id}
        renderItem={({ item }) => <ClaimRow claim={item} currency={currency} today={today} onPress={() => router.push({ pathname: '/claim/[id]', params: { id: item.id } })} />}
        ListHeaderComponent={header}
        ListEmptyComponent={(
          <EmptyState icon="document" title="No claims tracked">
            <Button icon="add" label="Add claim" accessibilityLabel="Add a claim to track" onPress={add} />
          </EmptyState>
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: space.l }}
      />
      {claims.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add claim" accessibilityLabel="Add a claim to track" onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hero: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  heroText: { flex: 1 },
  big: { fontSize: 34, lineHeight: 40, fontWeight: '600', textAlign: 'auto' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
