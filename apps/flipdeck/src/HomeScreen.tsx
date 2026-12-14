import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from './dates.ts';
import { demoDecks, demoOn, demoRoute } from './demo';
import { buildQueue, deckDue, dueCount, newLeftToday, streak, type Deck } from './domain';
import { nextStudy, whenLabel } from './forecast';
import { load, setDemo, useStore } from './store';
import { display, numeric, useTone, type Tone } from './theme';
import { Button, COLUMN, RoundButton } from './ui';

function Hero({ t, due, days, today, next, onStudy }: { t: Tone; due: number; days: string[]; today: string; next: { day: string; count: number } | null; onStudy: () => void }) {
  const run = streak(days, today);
  return (
    <View style={{ backgroundColor: t.accent, borderRadius: 28, padding: 22, gap: 14 }}>
      <View accessible accessibilityLabel={`${due} ${due === 1 ? 'card' : 'cards'} to study today`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
        <Text maxFontSizeMultiplier={1.2} style={{ color: t.onAccent, fontSize: 76, lineHeight: 80, fontWeight: '800', ...numeric }}>{due}</Text>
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
      ) : (
        <View accessible accessibilityLabel={next ? `Nothing due. Next: ${next.count} ${next.count === 1 ? 'card' : 'cards'} ${whenLabel(next.day, today)}` : 'Nothing due'} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="calendar" size={18} color={t.onAccent} />
          <Text style={{ color: t.onAccent, fontSize: 16, fontWeight: '600', flex: 1 }}>{next ? `Next: ${next.count} ${next.count === 1 ? 'card' : 'cards'} ${whenLabel(next.day, today)}` : 'Nothing due'}</Text>
        </View>
      )}
    </View>
  );
}

function DeckRow({ t, deck, today, newLeft, onOpen }: { t: Tone; deck: Deck; today: string; newLeft: number; onOpen: () => void }) {
  const c = dueCount(deck, today);
  const due = deckDue(deck, today, newLeft);
  const { fontScale } = useWindowDimensions();
  const label = `${deck.name}, ${deck.cards.length} cards, ${due} due`;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ backgroundColor: t.card, borderRadius: 22, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.92 : 1 })}>
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: t.okTint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="card" size={26} color={t.accent} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={fontScale > 1.3 ? 2 : 1} style={{ color: t.ink, fontSize: 18, fontWeight: '700', fontFamily: display }}>{deck.name}</Text>
        <Text numberOfLines={fontScale > 1.3 ? 2 : 1} style={{ color: t.muted, fontSize: 14 }}>{deck.cards.length} {deck.cards.length === 1 ? 'card' : 'cards'}{c.fresh ? ` · ${c.fresh} new` : ''}</Text>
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

  const newLeft = useMemo(() => newLeftToday(decks, today, settings.newPerDay), [decks, today, settings.newPerDay]);
  const due = useMemo(() => buildQueue(decks, today, newLeft).length, [decks, today, newLeft]);
  const next = useMemo(() => (due === 0 ? nextStudy(decks, today, settings.newPerDay) : null), [due, decks, today, settings.newPerDay]);
  const addDeck = () => router.push('/new-deck');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ ...COLUMN, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 4, flexDirection: 'row', alignItems: 'center' }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.5} style={{ flex: 1, color: t.ink, fontSize: 30, fontWeight: '800', fontFamily: display }}>Flipdeck</Text>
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
            ? <View style={{ paddingBottom: 14 }}><Hero t={t} due={due} days={days} today={today} next={next} onStudy={() => router.push('/study')} /></View>
            : <View style={{ paddingBottom: 10 }}><DeckRow t={t} deck={item.deck} today={today} newLeft={newLeft} onOpen={() => router.push({ pathname: '/deck', params: { id: item.deck.id } })} /></View>}
        />
      )}
    </SafeAreaView>
  );
}
