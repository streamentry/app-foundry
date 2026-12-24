import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { roughly, withUnit } from '../src/domain/amount.ts';
import { learn } from '../src/domain/demand.ts';
import { MAX_ITEMS } from '../src/domain/truck.ts';
import { go } from '../src/nav.ts';
import { useTruck } from '../src/store.ts';
import { Button, Footer, Note } from '../src/ui/kit.tsx';
import { CARD, sides, useInk } from '../src/ui/theme.ts';
import { Glyph, Text } from '../src/ui/type.tsx';

export default function MenuScreen() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { truck } = useTruck();
  const full = truck.items.length >= MAX_ITEMS;
  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: 16, ...sides(inset), gap: 10 }}>
        {truck.items.map((i) => {
          const l = learn(truck, i, '');
          const seen = l.used.length;
          const from = seen === 0 ? 'your guess' : `last ${seen === 1 ? 'day' : `${seen} days`}`;
          return (
            <Pressable key={i.id} onPress={() => go({ pathname: '/item-form', params: { id: i.id } })} accessibilityRole="button"
              accessibilityLabel={`${i.name}. ${roughly(l.rate, i.unit)} per 100 customers, ${from}. Batches of ${withUnit(i.batch, i.unit)}`}
              style={({ pressed }) => ({ minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: CARD, padding: 14, backgroundColor: pressed ? p.press : p.card })}>
              <Glyph name={seen === 0 ? 'hint' : 'chart'} size={22} color={seen === 0 ? p.muted : p.ready} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ color: p.ink, fontSize: 18, fontWeight: '700' }}>{i.name}</Text>
                <Text style={{ color: p.muted, fontSize: 15 }}>{`${roughly(l.rate, i.unit)} per 100, ${from}`}</Text>
              </View>
              <Glyph name="chevronRight" size={16} color={p.muted} />
            </Pressable>
          );
        })}
        {full ? <Note tone="muted">{`The menu holds ${MAX_ITEMS} items.`}</Note> : null}
      </ScrollView>
      <Footer><Button icon="add" label="Add item" disabled={full} onPress={() => go('/item-form')} /></Footer>
    </View>
  );
}
