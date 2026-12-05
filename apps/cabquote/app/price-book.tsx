import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { savePriceItem } from '../src/data/repository';
import { KIND_LABELS, makePriceItem, newId, STARTER_ITEMS, type PriceItem } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, Row } from '../src/ui/components';
import { money } from '../src/ui/format';
import { space, tabular, useCabTheme } from '../src/ui/theme';

export default function PriceBook() {
  const { records, refresh } = useApp();
  const { p } = useCabTheme();
  const insets = useSafeAreaInsets();
  const [error, setError] = useState<string | null>(null);
  const currency = records.settings.currency;
  const items = records.priceItems;

  const addStarters = async () => {
    setError(null);
    try {
      for (const s of STARTER_ITEMS) await savePriceItem(makePriceItem({ id: newId('pi'), name: s.name, kind: s.kind, unit: s.unit, priceMinor: null }));
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The starter names could not be added.');
    }
  };

  const add = () => router.push('/item-form');
  const render = (item: PriceItem) => (
    <Row
      icon={item.kind === 'labor' ? 'wrench' : item.kind === 'parts' ? 'box' : 'tag'}
      title={item.name}
      subtitle={`${KIND_LABELS[item.kind]} · per ${item.unit}`}
      trailing={<Text style={[styles.price, tabular, { color: item.priceMinor === null ? p.owed : p.ink }]}>{item.priceMinor === null ? 'No price' : money(item.priceMinor, currency)}</Text>}
      accessibilityLabel={`${item.name}, ${KIND_LABELS[item.kind]}, ${item.priceMinor === null ? 'no price yet' : money(item.priceMinor, currency)}`}
      hint="Opens the item to edit"
      onPress={() => router.push({ pathname: '/item-form', params: { id: item.id } })}
    />
  );

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={items}
        renderItem={({ item }) => render(item)}
        keyExtractor={(i) => i.id}
        ListHeaderComponent={error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
        ListEmptyComponent={(
          <EmptyState icon="list" title="Price book is empty">
            <Button icon="add" label="Add item" accessibilityLabel="Add a price book item" onPress={add} />
            <Button kind="quiet" icon="list" label="Starter names" accessibilityLabel="Add five starter names without prices" hint="Names only. You set the prices." onPress={() => void addStarters()} />
            <Body muted>Starter names have no prices. Edit them any time.</Body>
          </EmptyState>
        )}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: space.l }}
      />
      {items.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: p.canvas, borderTopColor: p.rule, paddingBottom: insets.bottom + space.m }]}>
          <Button icon="add" label="Add item" accessibilityLabel="Add a price book item" onPress={add} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  price: { fontSize: 17, fontWeight: '600' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
