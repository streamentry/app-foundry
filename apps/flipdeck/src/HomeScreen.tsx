import { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from './dates.ts';
import { demoDecks, demoOn, demoRoute } from './demo';
import { buildQueue, dueCount, streak, type Deck } from './domain';
import { load, setDemo, useStore } from './store';
import { display, numeric, useTone, type Tone } from './theme';
import { Button, COLUMN, RoundButton } from './ui';
import { useCallback } from 'react';

function Hero({ t, due, days, today, onStudy }: { t: Tone; due: number; days: string[]; today: string; onStudy: () => void }) {
  const run = streak(days, today);
  return (
    <View style={{ backgroundColor: t.accent, borderRadius: 28, padding: 22, gap: 14 }}>
      <View accessible accessibilityLabel={`${due} ${due === 1 ? 'card' : 'cards'} to study today`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Text style={{ color: t.onAccent, fontSize: 76, lineHeight: 80, fontWeight: '800', ...numeric }}>{due}</Text>
        <Text style={{ color: t.onAccent, fontSize: 18, fontWeight: '600', paddingBottom: 12, flex: 1 }}>{due === 1 ? 'card' : 'cards'} to study</Text>
      </View>
      {run > 0 ? (
        <View accessible accessibilityLabel={`${run} day streak`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="flame" size={18} color={t.onAccent} />
          <Text style={{ color: t.onAccent, fontSize: 15, fontWeight: '700' }}>{run} day{run === 1 ? '' : 's'} in a row</Text>
        </View>
      ) : null}
      {due > 0 ? (
        <Pressable onPress={onStudy} accessibilityRole="button" accessibilityLabel="Study now"
          style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: t.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: pressed ? 0.9 : 1 })}>
          <Icon name="play" size={18} color={t.accent} />
          <Text style={{ color: t.accent, fontSize: 17, fontWeight: '800', fontFamily: display }}>Study</Text>
        </Pressable>
      ) : <Text style={{ color: t.onAccent, fontSize: 16 }}>Nothing due. Come back tomorrow.</Text>}
    </View>
  );
}

function DeckRow({ t, deck, today, onOpen }: { t: Tone; deck: Deck; today: string; onOpen: () => void }) {
  const c = dueCount(deck, today);
  const due = c.review + c.fresh;
  const label = `${deck.name}, ${deck.cards.length} cards, ${due} due`;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ backgroundColor: t.card, borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.92 : 1 })}>
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: t.okTint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="card" size={26} color={t.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 18, fontWeight: '700', fontFamily: display }}>{deck.name}</Text>
        <Text numberOfLines={1} style={{ color: t.muted, fontSize: 14 }}>{deck.cards.length} {deck.cards.length === 1 ? 'card' : 'cards'}{c.fresh ? ` · ${c.fresh} new` : ''}</Text>
      </View>
      {due > 0 ? (
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ minWidth: 40, height: 32, borderRadius: 16, paddingHorizontal: 10, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: t.onAccent, fontSize: 15, fontWeight: '800', ...numeric }}>{due}</Text>
        </View>
      ) : <Icon name="done" size={26} color={t.good} />}
      <Icon name="chevronRight" size={16} color={t.muted} />
    </Pressable>
  );
}

export default function HomeScreen() {
  const t = useTone();
  const router = useRouter();
  const { ready, decks, settings, days } = useStore();
  const [today, setToday] = useState(() => dayKey(new Date()));

  useEffect(() => {
    if (demoOn()) {
      const d = demoDecks();
      setDemo(d.decks, d.days);
      const r = demoRoute();
      if (r) setTimeout(() => router.push(r as never), 300);
    } else void load();
  }, [router]);
  useFocusEffect(useCallback(() => { setToday(dayKey(new Date())); }, []));

  const due = useMemo(() => buildQueue(decks, today, settings.newPerDay).length, [decks, today, settings.newPerDay]);
  const addDeck = () => router.push('/new-deck');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ ...COLUMN, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4, flexDirection: 'row', alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ flex: 1, color: t.ink, fontSize: 30, fontWeight: '800', fontFamily: display }}>Flipdeck</Text>
        <RoundButton t={t} icon="add" label="New deck" onPress={addDeck} />
        <RoundButton t={t} icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {ready && decks.length === 0 ? (
        <View style={{ alignItems: 'center', gap: 14, paddingVertical: 56, paddingHorizontal: 24 }}>
          <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: t.okTint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="card" size={56} color={t.accent} />
          </View>
          <Text style={{ color: t.ink, fontSize: 24, fontWeight: '800', fontFamily: display }}>No decks yet</Text>
          <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center' }}>Make a deck and add cards to start studying.</Text>
          <Button t={t} icon="add" label="New deck" onPress={addDeck} />
        </View>
      ) : (
        <FlashList
          data={[{ k: 'hero' as const }, ...decks.map((deck) => ({ k: 'deck' as const, deck }))]}
          keyExtractor={(i) => (i.k === 'hero' ? 'hero' : i.deck.id)}
          getItemType={(i) => i.k}
          contentContainerStyle={{ ...COLUMN, paddingHorizontal: 16, paddingBottom: 40 }}
          renderItem={({ item }) => item.k === 'hero'
            ? <View style={{ paddingBottom: 14 }}><Hero t={t} due={due} days={days} today={today} onStudy={() => router.push('/study')} /></View>
            : <View style={{ paddingBottom: 10 }}><DeckRow t={t} deck={item.deck} today={today} onOpen={() => router.push({ pathname: '/deck', params: { id: item.deck.id } })} /></View>}
        />
      )}
    </SafeAreaView>
  );
}
