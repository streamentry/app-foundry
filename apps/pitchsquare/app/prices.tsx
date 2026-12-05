import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { savePriceItems } from '../src/data/repository';
import { makePriceItem, newId, nextPosition, STARTER_ITEMS, UNIT_NAMES, type PriceItem } from '../src/domain/model';
import { formatMoney } from '../src/domain/units';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, ScreenFooter } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { fonts, MIN_TARGET, RADIUS, space, tabular, usePitchTheme } from '../src/ui/theme';

function ItemRow({ item, symbol }: { item: PriceItem; symbol: string }) {
  const { p } = usePitchTheme();
  const price = item.priceCents === null ? 'No price yet' : `${formatMoney(item.priceCents, symbol)} ${UNIT_NAMES[item.unit]}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}. ${price}.`}
      accessibilityHint="Edit this item"
      onPress={() => router.push({ pathname: '/price-form', params: { id: item.id } })}
      style={({ pressed }) => [styles.row, { borderColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <Text style={[styles.name, { color: p.ink }]}>{item.name}</Text>
      <Text style={[styles.price, tabular, { color: item.priceCents === null ? p.warn : p.ink }]}>{price}</Text>
    </Pressable>
  );
}

export default function Prices() {
  const { p } = usePitchTheme();
  const insets = useSafeAreaInsets();
  const { priceItems, settings, refresh } = useRecords();
  const [error, setError] = useState<string | null>(null);

  const addStarters = async () => {
    setError(null);
    const have = new Set(priceItems.map((i) => i.name.toLowerCase()));
    const missing = STARTER_ITEMS.filter((s) => !have.has(s.name.toLowerCase()));
    let position = nextPosition(priceItems);
    try {
      await savePriceItems(missing.map((s) => makePriceItem({ id: newId('pi'), name: s.name, unit: s.unit, measure: s.measure, priceCents: null, position: position++ })));
      hapticSuccess();
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The starter names could not be added.');
    }
  };

  const header = (
    <View style={{ paddingTop: space.s }}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>Your own prices, kept on this device. Estimate lines copy a price when you add them, so changing it here does not alter an estimate you have already made.</Body>
      {priceItems.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>No items yet</Text>
          <Body muted>Add the items you price, or start from generic names such as shingles, underlayment and install labour. The starter names have no prices; enter your own.</Body>
        </View>
      ) : null}
      <Button kind="quiet" label="Add starter names" hint="Adds item names only, without prices" onPress={addStarters} />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList<PriceItem>
        data={priceItems}
        keyExtractor={(i) => i.id}
        ListHeaderComponent={header}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 120 + insets.bottom }}
        renderItem={({ item }) => <ItemRow item={item} symbol={settings.currency} />}
      />
      <ScreenFooter footer={<Button label="Add price item" onPress={() => router.push('/price-form')} />} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, padding: space.m, borderWidth: 1, borderRadius: RADIUS, marginTop: space.s },
  name: { flex: 1, fontSize: 17, fontWeight: '600' },
  price: { fontSize: 15, fontWeight: '600', flexShrink: 1, textAlign: 'right' },
  empty: { borderWidth: 1, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  emptyTitle: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700', marginBottom: space.xs },
});
