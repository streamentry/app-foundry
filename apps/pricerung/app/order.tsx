import { Alert, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { useTrack } from '@foundry/telemetry';
import { currencyOf, money } from '../src/domain/money.ts';
import { buildOrder, orderText } from '../src/domain/order.ts';
import { describePack } from '../src/domain/pack.ts';
import { shareText } from '../src/services/files.ts';
import { useBook } from '../src/store.ts';
import { ActionButton, EmptyState, IconButton, LabelCard, Note } from '../src/ui/kit.tsx';
import { EDGE, figure, sides, useInk } from '../src/ui/theme.ts';

export default function OrderScreen() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const track = useTrack();
  const { book, currency: code } = useBook();
  const currency = currencyOf(code);
  const order = buildOrder(book.items);
  const show = (m: number): string => money(currency, m);
  const share = (supplier?: string): void => {
    shareText(orderText(order, show, supplier)).then((sent) => { if (sent) track('feature_used', { feature: 'order_shared' }); }).catch(() => Alert.alert('Could not share', 'Try again.'));
  };
  if (order.groups.length === 0) {
    return (
      <EmptyState icon="cart" title="Nothing needed yet">
        <Text style={{ color: p.muted, fontSize: 16, textAlign: 'center' }}>Set an amount on an item with a price.</Text>
        <ActionButton icon="list" label="All items" onPress={() => router.back()} />
      </EmptyState>
    );
  }
  const compared = order.single.filter((s) => s.missing === 0);
  const [cheapest] = compared;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, ...sides(inset), gap: 16 }}>
        <View style={{ gap: 6 }}>
          <Text style={[{ color: p.ink, fontSize: 52 }, figure]}>{show(order.total)}</Text>
          {order.saving !== null && cheapest ? (
            <Note tone={order.saving > 0 ? 'best' : 'muted'}>{order.saving > 0 ? `${show(order.saving)} less than all from ${cheapest.supplier}` : `${cheapest.supplier} alone costs the same`}</Note>
          ) : <Note tone="muted">No supplier has a price for every item</Note>}
          {order.unpriced.length > 0 ? <Note tone="high">{`No price: ${order.unpriced.join(', ')}`}</Note> : null}
        </View>
        {order.groups.map((g) => (
          <LabelCard key={g.supplier} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="truck" size={22} color={p.ink} />
              <Text accessibilityRole="header" style={{ flex: 1, color: p.ink, fontSize: 19, fontWeight: '800' }}>{g.supplier}</Text>
              <IconButton icon="share" label={`Share ${g.supplier} order`} onPress={() => share(g.supplier)} />
            </View>
            {g.lines.map((l) => (
              <View key={l.item.id} accessible style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderColor: p.rule, paddingTop: 10 }}>
                <Text style={[{ color: p.ink, fontSize: 30, minWidth: 34, textAlign: 'center' }, figure]}>{l.cases}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>{l.item.name}</Text>
                  <Text style={{ color: p.muted, fontSize: 15 }}>{l.cases === 1 ? 'case' : 'cases'} of {describePack(l.quote.pack)}</Text>
                </View>
                <Text style={[{ color: p.ink, fontSize: 21 }, figure]}>{show(l.total)}</Text>
              </View>
            ))}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', borderTopWidth: EDGE, borderColor: p.ink, paddingTop: 8 }}>
              <Text style={{ color: p.ink, fontSize: 16, fontWeight: '700' }}>Total</Text>
              <Text style={[{ color: p.ink, fontSize: 25 }, figure]}>{show(g.total)}</Text>
            </View>
          </LabelCard>
        ))}
        <Text style={{ color: p.muted, fontSize: 14 }}>Before tax, delivery and order minimums.</Text>
      </ScrollView>
      <View style={{ ...sides(inset), paddingTop: 10, paddingBottom: Math.max(inset.bottom, 14), borderTopWidth: EDGE, borderColor: p.ink }}>
        <ActionButton icon="share" label="Share order" onPress={() => share()} />
      </View>
    </View>
  );
}
