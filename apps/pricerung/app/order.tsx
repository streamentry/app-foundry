import { Alert, ScrollView, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTrack } from '@foundry/telemetry';
import { currencyOf, money } from '../src/domain/money.ts';
import { buildOrder, orderText, rivalOf } from '../src/domain/order.ts';
import { isLargeText } from '../src/domain/growth.ts';
import { describePack } from '../src/domain/pack.ts';
import { shareText } from '../src/services/files.ts';
import { useBook } from '../src/store.ts';
import { Figure, Glyph, Text } from '../src/ui/type.tsx';
import { ActionButton, EmptyState, Footer, IconButton, LabelCard, Note } from '../src/ui/kit.tsx';
import { EDGE, sides, useInk } from '../src/ui/theme.ts';

export default function OrderScreen() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const large = isLargeText(useWindowDimensions().fontScale);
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
  const rival = rivalOf(order);
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, ...sides(inset), gap: 16 }}>
        <View style={{ gap: 6 }}>
          <Figure size={52} color={p.ink} numberOfLines={1} adjustsFontSizeToFit>{show(order.total)}</Figure>
          {rival ? (
            <Note tone={rival.saving > 0 ? 'best' : 'muted'}>{rival.saving > 0 ? `${show(rival.saving)} less than all from ${rival.supplier}` : `${rival.supplier} alone costs the same`}</Note>
          ) : order.groups.length > 1 ? <Note tone="muted">No supplier has a price for every item</Note> : null}
          {order.unpriced.length > 0 ? <Note tone="high">{`No price: ${order.unpriced.join(', ')}`}</Note> : null}
        </View>
        {order.groups.map((g) => (
          <LabelCard key={g.supplier} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Glyph name="truck" size={22} color={p.ink} />
              <Text accessibilityRole="header" style={{ flex: 1, color: p.ink, fontSize: 19, fontWeight: '800' }}>{g.supplier}</Text>
              <IconButton icon="share" label={`Share ${g.supplier} order`} onPress={() => share(g.supplier)} />
            </View>
            {g.lines.map((l) => (
              <View key={l.item.id} accessible style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderColor: p.rule, paddingTop: 10 }}>
                <Figure size={30} color={p.ink} style={{ minWidth: 34, textAlign: 'center' }}>{l.cases}</Figure>
                <View style={{ flex: 1, flexDirection: large ? 'column' : 'row', alignItems: large ? 'flex-start' : 'center', gap: large ? 4 : 12 }}>
                  <View style={{ flex: large ? undefined : 1 }}>
                    <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>{l.item.name}</Text>
                    <Text style={{ color: p.muted, fontSize: 15 }}>{l.cases === 1 ? 'case' : 'cases'} of {describePack(l.quote.pack)}</Text>
                  </View>
                  <Figure size={21} color={p.ink}>{show(l.total)}</Figure>
                </View>
              </View>
            ))}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 12, borderTopWidth: EDGE, borderColor: p.ink, paddingTop: 8 }}>
              <Text style={{ color: p.ink, fontSize: 16, fontWeight: '700' }}>Total</Text>
              <Figure size={25} color={p.ink}>{show(g.total)}</Figure>
            </View>
          </LabelCard>
        ))}
        <Text style={{ color: p.muted, fontSize: 14 }}>Before tax, delivery and order minimums.</Text>
      </ScrollView>
      <Footer>
        <ActionButton icon="share" label="Share order" onPress={() => share()} />
      </Footer>
    </View>
  );
}
