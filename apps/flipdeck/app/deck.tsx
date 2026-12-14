import { useState } from 'react';
import { Alert, Pressable, Share, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey, daysBetween } from '../src/dates';
import { MAX_CARDS, deckDue, deckToText, isDue, newLeftToday, type Card } from '../src/domain';
import { removeDeck, totalCards, useStore } from '../src/store';
import { cardFont, display, useTone, type Tone } from '../src/theme';
import { Button, COLUMN, RoundButton } from '../src/ui';

function CardRow({ t, card, today, onOpen }: { t: Tone; card: Card; today: string; onOpen: () => void }) {
  const due = isDue(card, today);
  const chip = !card.seen ? 'New' : due ? 'Due' : `${daysBetween(today, card.due)}d`;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${card.front}. ${card.back}. ${chip}`} accessibilityHint="Edit card"
      style={({ pressed }) => ({ backgroundColor: t.card, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.92 : 1 })}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={2} style={{ color: t.ink, fontSize: 18, fontFamily: cardFont }}>{card.front}</Text>
        <Text numberOfLines={2} style={{ color: t.muted, fontSize: 15 }}>{card.back}</Text>
      </View>
      <View style={{ minWidth: 48, height: 28, borderRadius: 14, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: due ? t.accent : t.okTint }}>
        <Text style={{ color: due ? t.onAccent : t.accent, fontSize: 13, fontWeight: '800' }}>{chip}</Text>
      </View>
    </Pressable>
  );
}

export default function DeckScreen() {
  const t = useTone();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { decks, settings } = useStore();
  const [today] = useState(() => dayKey(new Date()));
  const deck = decks.find((d) => d.id === id);
  if (!deck) return <View style={{ flex: 1 }} />;
  const due = deckDue(deck, today, newLeftToday(decks, today, settings.newPerDay));

  const confirmDelete = () => {
    Alert.alert(`Delete ${deck.name}?`, `${deck.cards.length} ${deck.cards.length === 1 ? 'card' : 'cards'} and their review history are deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { removeDeck(deck.id); router.back(); } },
    ]);
  };
  const full = totalCards() >= MAX_CARDS;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{
        title: deck.name,
        headerRight: () => (
          <View style={{ flexDirection: 'row' }}>
            <RoundButton t={t} icon="edit" label="Rename deck" onPress={() => router.push({ pathname: '/new-deck', params: { id: deck.id } })} />
            <RoundButton t={t} icon="share" label="Share deck" onPress={() => { void Share.share({ message: deckToText(deck) }); }} disabled={deck.cards.length === 0} />
            <RoundButton t={t} icon="delete" label="Delete deck" onPress={confirmDelete} />
          </View>
        ),
      }} />
      <FlashList
        data={deck.cards}
        keyExtractor={(x) => x.id}
        contentContainerStyle={{ ...COLUMN, padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={(
          <View style={{ gap: 12, paddingBottom: 14 }}>
            <View accessible accessibilityLabel={`${due} due, ${deck.cards.length} cards`} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text style={{ color: t.accent, fontSize: 44, fontWeight: '800', fontFamily: display }}>{due}</Text>
              <Text style={{ color: t.muted, fontSize: 16 }}>due · {deck.cards.length} {deck.cards.length === 1 ? 'card' : 'cards'}</Text>
            </View>
            <Button t={t} icon="play" label="Study" disabled={due === 0} onPress={() => router.push({ pathname: '/study', params: { deck: deck.id } })} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Button t={t} icon="add" label="Add card" quiet disabled={full} onPress={() => router.push({ pathname: '/card', params: { deck: deck.id } })} /></View>
              <View style={{ flex: 1 }}><Button t={t} icon="list" label="Paste" quiet disabled={full} onPress={() => router.push({ pathname: '/bulk', params: { deck: deck.id } })} /></View>
            </View>
          </View>
        )}
        ListEmptyComponent={(
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36 }}>
            <Icon name="card" size={44} color={t.muted} />
            <Text style={{ color: t.ink, fontSize: 20, fontWeight: '800', fontFamily: display }}>No cards yet</Text>
            <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>Add a card, or paste a list.</Text>
          </View>
        )}
        renderItem={({ item }) => <View style={{ paddingBottom: 10 }}><CardRow t={t} card={item} today={today} onOpen={() => router.push({ pathname: '/card', params: { id: item.id } })} /></View>}
      />
    </View>
  );
}
