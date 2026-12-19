import { useMemo, useState } from 'react';
import { Alert, Pressable, Share, Text, TextInput, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { dayKey, daysBetween } from '../src/dates';
import { MAX_CARDS, deckDue, deckToText, isDue, newLeftToday, type Card } from '../src/domain';
import { t as S } from '../src/i18n';
import { filterCards } from '../src/search';
import { removeDeck, totalCards, useStore } from '../src/store';
import { cardFont, display, useTone, type Tone } from '../src/theme';
import { Button, COLUMN, RoundButton } from '../src/ui';

/** Search appears once a deck is long enough that scrolling to a card is slower than typing. */
const SEARCH_FROM = 8;

interface Status { icon: IconName; chip: string; spoken: string; filled: boolean }
/** Each card's status is a symbol plus a word, never colour alone. */
function statusOf(card: Card, today: string): Status {
  if (!card.seen) return { icon: 'todo', chip: S.chipNew, spoken: S.chipNew, filled: false };
  if (isDue(card, today)) return { icon: 'play', chip: S.chipDue, spoken: S.chipDue, filled: true };
  const days = daysBetween(today, card.due);
  return { icon: 'calendar', chip: S.chipDays(days), spoken: S.dueInSpoken(days), filled: false };
}

function CardRow({ t, card, today, onOpen }: { t: Tone; card: Card; today: string; onOpen: () => void }) {
  const st = statusOf(card, today);
  const fg = st.filled ? t.onAccent : t.accent;
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${card.front}. ${card.back}. ${st.spoken}`} accessibilityHint={S.editCardHint}
      style={({ pressed }) => ({ backgroundColor: t.card, borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.line, opacity: pressed ? 0.92 : 1 })}>
      <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: st.filled ? t.accent : t.okTint }}>
        <Icon name={st.icon} size={20} color={fg} />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text numberOfLines={2} style={{ color: t.ink, fontSize: 18, fontFamily: cardFont }}>{card.front}</Text>
        <Text numberOfLines={2} style={{ color: t.muted, fontSize: 15 }}>{card.back}</Text>
      </View>
      <View style={{ minWidth: 48, minHeight: 28, borderRadius: 14, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: st.filled ? t.accent : t.okTint }}>
        <Text maxFontSizeMultiplier={1.5} style={{ color: fg, fontSize: 13, fontWeight: '800' }}>{st.chip}</Text>
      </View>
    </Pressable>
  );
}

function SearchField({ t, query, onChange, shown, total }: { t: Tone; query: string; onChange: (q: string) => void; shown: number; total: number }) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ minHeight: 48, borderRadius: 24, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, flexDirection: 'row', alignItems: 'center', paddingStart: 14, gap: 8 }}>
        <Icon name="search" size={18} color={t.muted} />
        <TextInput value={query} onChangeText={onChange} placeholder={S.searchCards} placeholderTextColor={t.muted} accessibilityLabel={S.searchCards}
          returnKeyType="search" autoCorrect={false} clearButtonMode="never"
          style={{ flex: 1, minHeight: 46, color: t.ink, fontSize: 17 }} />
        {query ? <RoundButton t={t} icon="close" label={S.clearSearch} onPress={() => onChange('')} /> : null}
      </View>
      {query.trim() ? (
        <Text accessibilityLiveRegion="polite" style={{ color: t.muted, fontSize: 14, paddingHorizontal: 6 }}>{S.searchCount(shown, total)}</Text>
      ) : null}
    </View>
  );
}

export default function DeckScreen() {
  const t = useTone();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { decks, settings } = useStore();
  const [today] = useState(() => dayKey(new Date()));
  const [query, setQuery] = useState('');
  const deck = decks.find((d) => d.id === id);
  const cards = useMemo(() => (deck ? filterCards(deck.cards, query) : []), [deck, query]);
  if (!deck) return <View style={{ flex: 1 }} />;
  const due = deckDue(deck, today, newLeftToday(decks, today, settings.newPerDay));
  const searching = query.trim().length > 0;

  const confirmDelete = () => {
    Alert.alert(S.deleteDeckTitle(deck.name), S.deleteDeckBody(deck.cards.length), [
      { text: S.cancel, style: 'cancel' },
      { text: S.delete, style: 'destructive', onPress: () => { removeDeck(deck.id); router.back(); } },
    ]);
  };
  const full = totalCards() >= MAX_CARDS;

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{
        title: deck.name,
        headerRight: () => (
          <View style={{ flexDirection: 'row' }}>
            <RoundButton t={t} icon="edit" label={S.renameDeck} onPress={() => router.push({ pathname: '/new-deck', params: { id: deck.id } })} />
            <RoundButton t={t} icon="share" label={S.shareDeck} onPress={() => { void Share.share({ message: deckToText(deck) }); }} disabled={deck.cards.length === 0} />
            <RoundButton t={t} icon="delete" label={S.deleteDeck} onPress={confirmDelete} />
          </View>
        ),
      }} />
      <FlashList
        data={cards}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ ...COLUMN, padding: 16, paddingBottom: 40 }}
        ListHeaderComponent={(
          <View style={{ gap: 12, paddingBottom: 14 }}>
            <View accessible accessibilityLabel={S.deckHeaderSpoken(due, deck.cards.length)} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
              <Text maxFontSizeMultiplier={1.3} style={{ color: t.accent, fontSize: 44, fontWeight: '800', fontFamily: display }}>{due}</Text>
              <Text style={{ color: t.muted, fontSize: 16, flexShrink: 1 }}>{S.deckHeaderUnit(due, deck.cards.length)}</Text>
            </View>
            <Button t={t} icon="play" label={S.study} disabled={due === 0} onPress={() => router.push({ pathname: '/study', params: { deck: deck.id } })} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Button t={t} icon="add" label={S.addCard} quiet disabled={full} onPress={() => router.push({ pathname: '/card', params: { deck: deck.id } })} /></View>
              <View style={{ flex: 1 }}><Button t={t} icon="list" label={S.paste} quiet disabled={full} onPress={() => router.push({ pathname: '/bulk', params: { deck: deck.id } })} /></View>
            </View>
            {deck.cards.length >= SEARCH_FROM || searching ? <SearchField t={t} query={query} onChange={setQuery} shown={cards.length} total={deck.cards.length} /> : null}
          </View>
        )}
        ListEmptyComponent={searching ? (
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36 }}>
            <Icon name="search" size={44} color={t.muted} />
            <Text style={{ color: t.ink, fontSize: 20, fontWeight: '800', fontFamily: display }}>{S.noMatchTitle}</Text>
            <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>{S.noMatchHint}</Text>
          </View>
        ) : (
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36 }}>
            <Icon name="card" size={44} color={t.muted} />
            <Text style={{ color: t.ink, fontSize: 20, fontWeight: '800', fontFamily: display }}>{S.noCardsTitle}</Text>
            <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>{S.noCardsHint}</Text>
          </View>
        )}
        renderItem={({ item }) => <View style={{ paddingBottom: 10 }}><CardRow t={t} card={item} today={today} onOpen={() => router.push({ pathname: '/card', params: { id: item.id } })} /></View>}
      />
    </View>
  );
}
