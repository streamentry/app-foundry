import { useCallback, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { withUnit } from '../src/domain/amount.ts';
import { addDays, dateOf, dateText } from '../src/domain/dates.ts';
import { closedDays } from '../src/domain/demand.ts';
import { binned } from '../src/domain/truck.ts';
import type { Day } from '../src/domain/types.ts';
import { go } from '../src/nav.ts';
import { useTruck } from '../src/store.ts';
import { Card, Heading, Note } from '../src/ui/kit.tsx';
import { CARD, sides, useInk } from '../src/ui/theme.ts';
import { Figure, Glyph, Text } from '../src/ui/type.tsx';

export default function HistoryScreen() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { truck } = useTruck();
  const today = dateOf(Date.now());
  const days = useMemo(() => closedDays(truck), [truck]);
  const bin = useMemo(() => binned(truck, addDays(today, -30)).slice(0, 5), [truck, today]);
  const renderItem = useCallback(({ item }: { item: Day }) => <Row day={item} today={today} />, [today]);
  const top = bin.length === 0 ? null : (
    <Card style={{ gap: 12, marginBottom: 14 }}>
      <Heading>Binned in 30 days</Heading>
      {bin.map((b) => (
        <View key={b.itemId} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Glyph name="delete" size={18} color={p.out} />
          <Text style={{ flex: 1, color: p.ink, fontSize: 16, fontWeight: '600' }}>{b.name}</Text>
          <Text style={{ color: p.muted, fontSize: 16, flexShrink: 1 }}>{`${withUnit(b.milli, b.unit)}, ${b.days} ${b.days === 1 ? 'day' : 'days'}`}</Text>
        </View>
      ))}
    </Card>
  );
  return (
    <FlashList data={days} renderItem={renderItem} keyExtractor={(d) => d.id} contentContainerStyle={{ paddingTop: 8, ...sides(inset), paddingBottom: inset.bottom + 20 }} ListHeaderComponent={top}
      ListEmptyComponent={<View style={{ alignItems: 'center', gap: 14, paddingVertical: 48 }}><Glyph name="history" size={48} color={p.muted} /><Text style={{ color: p.ink, fontSize: 19, fontWeight: '800' }}>No finished days yet</Text></View>} />
  );
}

function Row({ day, today }: { day: Day; today: string }) {
  const p = useInk();
  const out = day.lines.filter((l) => l.out && l.out.soldAt !== null);
  const bin = day.lines.filter((l) => l.out && l.out.left > 0 && !l.out.kept);
  return (
    <Pressable onPress={() => go({ pathname: '/close', params: { id: day.id } })} accessibilityRole="button" accessibilityHint="Opens this day to correct it"
      style={({ pressed }) => ({ borderRadius: CARD, padding: 16, marginBottom: 10, flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: pressed ? p.press : p.card })}>
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={{ color: p.muted, fontSize: 14, fontWeight: '700' }}>{dateText(day.date, today)}</Text>
        <Text style={{ color: p.ink, fontSize: 18, fontWeight: '700' }}>{day.pitchName}</Text>
        {out.length > 0 ? <Note tone="out" icon="empty">{`Ran out: ${out.map((l) => l.name).join(', ')}`}</Note> : null}
        {bin.length > 0 ? <Note tone="muted" icon="delete">{`Binned: ${bin.map((l) => l.name).join(', ')}`}</Note> : null}
        {out.length + bin.length === 0 ? <Note tone="ready">Nothing ran out, nothing binned</Note> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Figure size={24} color={p.ink}>{String(day.actual)}</Figure>
        <Text style={{ color: p.muted, fontSize: 13 }}>{`of ${day.expected}`}</Text>
      </View>
    </Pressable>
  );
}
