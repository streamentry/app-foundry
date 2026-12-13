import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from '../src/dates';
import { buildQueue, grade, streak, type Card, type Grade } from '../src/domain';
import { hapticSuccess } from '../src/haptics';
import { getDecks, markStudied, updateCard, useStore } from '../src/store';
import { cardFont, display, gradeLook, numeric, useTone } from '../src/theme';
import { Button, COLUMN } from '../src/ui';

const GRADES: Grade[] = ['again', 'good', 'easy'];
const MAX_REQUEUES = 2;

export default function StudyScreen() {
  const t = useTone();
  const router = useRouter();
  const { deck: deckId, demo } = useLocalSearchParams<{ deck?: string; demo?: string }>();
  const { settings, days } = useStore();
  const today = dayKey(new Date());
  const [queue, setQueue] = useState<string[]>(() => {
    const decks = deckId ? getDecks().filter((d) => d.id === deckId) : getDecks();
    return buildQueue(decks, today, settings.newPerDay).map((c) => c.id);
  });
  const [pos, setPos] = useState(0);
  const [shown, setShown] = useState(demo === '1');
  const [counts, setCounts] = useState({ again: 0, good: 0, easy: 0 });
  const requeues = useRef(new Map<string, number>());

  const total = useMemo(() => queue.length, [queue.length]);
  const current: Card | undefined = useMemo(() => {
    const id = queue[pos];
    return id ? getDecks().flatMap((d) => d.cards).find((c) => c.id === id) : undefined;
  }, [queue, pos]);
  const done = pos >= queue.length || !current;

  const answer = (g: Grade) => {
    if (!current) return;
    updateCard(current.id, (c) => grade(c, g, today));
    markStudied(today);
    setCounts((c) => ({ ...c, [g]: c[g] + 1 }));
    const n = requeues.current.get(current.id) ?? 0;
    if (g === 'again' && n < MAX_REQUEUES) { requeues.current.set(current.id, n + 1); setQueue((q) => [...q, current.id]); }
    if (pos + 1 >= queue.length + (g === 'again' && n < MAX_REQUEUES ? 1 : 0)) hapticSuccess();
    setShown(false);
    setPos((p) => p + 1);
  };

  if (queue.length === 0 || done) {
    const studied = counts.again + counts.good + counts.easy;
    const run = streak(days, today);
    return (
      <View style={{ ...COLUMN, flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 }}>
        <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: t.goodTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="done" size={60} color={t.good} />
        </View>
        <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 26, fontWeight: '800', fontFamily: display }}>{studied ? 'Session done' : 'Nothing due'}</Text>
        <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center' }}>
          {studied ? `${studied} ${studied === 1 ? 'review' : 'reviews'} · ${counts.good + counts.easy} remembered` : 'Come back tomorrow, or add more cards.'}
        </Text>
        {run > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="flame" size={18} color={t.accent} />
            <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>{run} day{run === 1 ? '' : 's'} in a row</Text>
          </View>
        ) : null}
        <View style={{ height: 8 }} />
        <Button t={t} icon="chevronLeft" label="Back" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, gap: 16, flexGrow: 1 }}>
      <View accessible accessibilityLabel={`Card ${pos + 1} of ${total}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: t.okTint, overflow: 'hidden' }}>
          <View style={{ height: 8, width: `${Math.round((pos / Math.max(1, total)) * 100)}%`, backgroundColor: t.accent, borderRadius: 4 }} />
        </View>
        <Text style={{ color: t.muted, fontSize: 15, fontWeight: '700', ...numeric }}>{pos + 1} / {total}</Text>
      </View>

      <Pressable onPress={() => setShown(true)} accessibilityRole="button" accessibilityLabel={shown ? `${current.front}. Answer: ${current.back}` : `${current.front}. Tap to show the answer`}
        style={{ backgroundColor: t.card, borderRadius: 28, borderWidth: 1, borderColor: t.line, padding: 28, minHeight: 300, justifyContent: 'center', gap: 20 }}>
        <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>FRONT</Text>
        <Text style={{ color: t.ink, fontSize: 32, lineHeight: 40, fontFamily: cardFont }}>{current.front}</Text>
        {shown ? (
          <>
            <View style={{ height: 1, backgroundColor: t.line }} />
            <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>ANSWER</Text>
            <Text style={{ color: t.accent, fontSize: 28, lineHeight: 36, fontFamily: cardFont }}>{current.back}</Text>
          </>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: 0.9 }}>
            <Icon name="reveal" size={18} color={t.muted} />
            <Text style={{ color: t.muted, fontSize: 15 }}>Tap to show the answer</Text>
          </View>
        )}
      </Pressable>

      {shown ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {GRADES.map((g) => {
            const look = gradeLook(g, t);
            const next = grade(current, g, today);
            const hint = g === 'again' ? 'Today' : `${next.interval}d`;
            return (
              <Pressable key={g} onPress={() => answer(g)} accessibilityRole="button" accessibilityLabel={`${look.label}, next in ${g === 'again' ? 'this session' : next.interval + ' days'}`}
                style={({ pressed }) => ({ flex: 1, minHeight: 72, borderRadius: 20, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center', gap: 4, opacity: pressed ? 0.85 : 1 })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name={look.icon} size={18} color={look.fg} />
                  <Text style={{ color: look.fg, fontSize: 17, fontWeight: '800', fontFamily: display }}>{look.label}</Text>
                </View>
                <Text style={{ color: look.fg, fontSize: 13, fontWeight: '600', ...numeric }}>{hint}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : <Button t={t} icon="reveal" label="Show answer" onPress={() => setShown(true)} />}
    </ScrollView>
  );
}
