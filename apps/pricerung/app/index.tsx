import { useCallback } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { useReviewAtRest } from '@foundry/review-request';
import { ageDays, ageText } from '../src/domain/age.ts';
import { rank } from '../src/domain/compare.ts';
import { currencyOf, unitMoney, type Currency } from '../src/domain/money.ts';
import { UNITS } from '../src/domain/units.ts';
import type { Item } from '../src/domain/types.ts';
import { review } from '../src/review.ts';
import { clearDelivered, refreshNudge } from '../src/services/nudges.ts';
import { startOver, useBook } from '../src/store.ts';
import { ActionButton, EmptyState, IconButton, Note } from '../src/ui/kit.tsx';
import { EDGE, RADIUS, figure, useInk } from '../src/ui/theme.ts';

export default function Items() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { book, currency: code, settings, unreadable, blocked } = useBook();
  const currency = currencyOf(code);
  const now = Date.now();
  useReviewAtRest(review, () => !blocked && unreadable === 0);
  const renderItem = useCallback(({ item }: { item: Item }) => <Row item={item} currency={currency} staleDays={settings.staleDays} now={now} />, [currency, settings.staleDays, now]);
  const items = book.items;
  if (blocked) {
    const fresh = (): void => Alert.alert('Start a new price book?', 'The unreadable data stays on this device but the app cannot show it.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Start new', style: 'destructive', onPress: () => {
        const result = startOver();
        if (result === 'failed') Alert.alert('That did not work', 'Free up storage, then try again.');
        else { if (result !== 'readable') clearDelivered(); refreshNudge(); }
        if (result === 'readable') Alert.alert('Your prices are back', 'They could be read this time. Nothing was set aside.');
      } },
    ]);
    return (
      <View style={{ flex: 1, justifyContent: 'center', paddingTop: inset.top, paddingBottom: inset.bottom }}>
        <EmptyState icon="warning" title="Your prices could not be read">
          <Text style={{ color: p.muted, fontSize: 16, textAlign: 'center' }}>Nothing was changed. Close the app and open it again first.</Text>
          <ActionButton kind="plain" icon="restore" label="Start new" onPress={fresh} />
        </EmptyState>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, paddingTop: inset.top, paddingLeft: inset.left, paddingRight: inset.right }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 8, paddingVertical: 6 }}>
        <Text accessibilityRole="header" style={[{ flex: 1, color: p.ink, fontSize: 34 }, figure]}>Price book</Text>
        {items.length > 0 ? <IconButton icon="cart" label="Order" onPress={() => router.push('/order')} /> : null}
        <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {!blocked && unreadable > 0 ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 10 }}>
          <Note tone="high">{`${unreadable} ${unreadable === 1 ? 'item' : 'items'} could not be read and ${unreadable === 1 ? 'is' : 'are'} kept aside.`}</Note>
        </View>
      ) : null}
      <FlashList data={items} renderItem={renderItem} keyExtractor={(i) => i.id} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16 }}
        ListEmptyComponent={<EmptyState icon="scale" title="Which supplier is cheaper?"><Text style={{ color: p.muted, fontSize: 16, textAlign: 'center' }}>Add an item you buy by the case.</Text></EmptyState>} />
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: Math.max(inset.bottom, 14), borderTopWidth: EDGE, borderColor: p.ink }}>
        <ActionButton icon="add" label="Add item" onPress={() => router.push('/item-form')} />
      </View>
    </View>
  );
}

function Row({ item, currency, staleDays, now }: { item: Item; currency: Currency; staleDays: number; now: number }) {
  const p = useInk();
  const rungs = rank(item, 'unit');
  const top = rungs[0];
  const old = top !== undefined && ageDays(top.quote.at, now) >= staleDays;
  const unit = UNITS[item.basis];
  const widest = rungs.at(-1)?.delta ?? 0;
  const label = top ? `${item.name}. Lowest ${top.quote.supplier}, ${unitMoney(currency, top.value)} per ${unit.spoken}. ${rungs.length} ${rungs.length === 1 ? 'price' : 'prices'}${old ? `, ${ageText(top.quote.at, now)}` : ''}` : `${item.name}. No prices yet`;
  return (
    <Pressable onPress={() => router.push({ pathname: '/item/[id]', params: { id: item.id } })} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 10, borderWidth: EDGE, borderColor: p.ink, borderRadius: RADIUS, backgroundColor: pressed ? p.press : p.label, paddingHorizontal: 12, paddingVertical: 10 })}>
      <View style={{ width: 26, height: 52 }}>
        <View style={{ position: 'absolute', left: 11, top: 0, bottom: 0, width: 3, backgroundColor: top ? p.ink : p.rule }} />
        {rungs.map((r) => <View key={r.quote.id} style={{ position: 'absolute', left: 0, width: 26, height: 5, top: widest > 0 ? (r.delta / widest) * 47 : 0, backgroundColor: r.best ? p.best : p.ink }} />)}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text numberOfLines={2} style={{ color: p.ink, fontSize: 18, fontWeight: '800' }}>{item.name}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          {old ? <Icon name="clock" size={14} color={p.high} weight="bold" /> : null}
          <Text numberOfLines={2} style={{ color: old ? p.high : p.muted, fontSize: 15, fontWeight: old ? '700' : '400', flexShrink: 1 }}>{top ? `${top.quote.supplier}${old ? `, ${ageText(top.quote.at, now)}` : ''}` : 'No prices yet'}</Text>
        </View>
      </View>
      {top ? (
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[{ color: p.ink, fontSize: 25 }, figure]}>{unitMoney(currency, top.value)}</Text>
          <Text style={{ color: p.muted, fontSize: 14 }}>per {unit.label}</Text>
        </View>
      ) : <Icon name="chevronRight" size={18} color={p.muted} />}
    </Pressable>
  );
}
