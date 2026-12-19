import { useMemo, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { dayKey } from '../src/dates';
import { buildQueue, grade, newLeftToday, streak, type Card, type Grade } from '../src/domain';
import { nextStudy } from '../src/forecast';
import { daysBetween } from '../src/dates';
import { t as S } from '../src/i18n';
import { hapticSuccess } from '../src/haptics';
import { review } from '../src/review';
import { answerSession, currentId, isFinished, startSession, undoSession, type Session } from '../src/session';
import { getDecks, markStudied, updateCard, useStore } from '../src/store';
import { cardFont, display, gradeLook, numeric, useTone } from '../src/theme';
import { Button, COLUMN, RoundButton } from '../src/ui';

const GRADES: Grade[] = ['again', 'good', 'easy'];
const MAX_REQUEUES = 2;

export default function StudyScreen() {
  const t = useTone();
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const { deck: deckId, demo } = useLocalSearchParams<{ deck?: string; demo?: string }>();
  const { decks, settings, days } = useStore();
  const [today] = useState(() => dayKey(new Date()));
  const [session, setSession] = useState<Session>(() => {
    const all = getDecks();
    const from = deckId ? all.filter((d) => d.id === deckId) : all;
    return startSession(buildQueue(from, today, newLeftToday(all, today, settings.newPerDay)).map((c) => c.id));
  });
  const [shown, setShown] = useState(demo === '1');

  const id = currentId(session);
  const current: Card | undefined = useMemo(() => (id ? decks.flatMap((d) => d.cards).find((c) => c.id === id) : undefined), [decks, id]);
  const done = isFinished(session) || !current;
  const canUndo = session.history.length > 0;

  const reveal = () => {
    if (shown || !current) return;
    setShown(true);
    AccessibilityInfo.announceForAccessibility(S.answerSpoken(current.back));
  };

  const answer = (g: Grade) => {
    if (!current) return;
    const next = answerSession(session, current, g, MAX_REQUEUES);
    if (next === session) return;
    updateCard(current.id, (c) => grade(c, g, today));
    markStudied(today);
    if (isFinished(next)) {
      hapticSuccess();
      if (demo !== '1') review.completed();
    }
    setSession(next);
    setShown(false);
  };

  const undo = () => {
    const back = undoSession(session);
    if (!back) return;
    updateCard(back.restore.id, () => back.restore);
    setSession(back.session);
    setShown(true);
    AccessibilityInfo.announceForAccessibility(S.undoneSpoken);
  };

  const header = (
    <Stack.Screen options={{ headerRight: () => <RoundButton t={t} icon="undo" label={S.undoLast} disabled={!canUndo} onPress={undo} /> }} />
  );

  if (done) {
    const { again, good, easy } = session.counts;
    const studied = again + good + easy;
    const run = streak(days, today);
    const next = studied ? null : nextStudy(decks, today, settings.newPerDay);
    const nextText = next ? S.nextStudy(next.count, daysBetween(today, next.day)) : S.addCardsToStart;
    return (
      <View style={{ ...COLUMN, flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 }}>
        {header}
        <View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: t.goodTint, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="done" size={60} color={t.good} />
        </View>
        <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 26, fontWeight: '800', fontFamily: display, textAlign: 'center' }}>{studied ? S.sessionDone : S.nothingDue}</Text>
        {studied ? (
          <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center' }}>
            {S.sessionSummary(studied, good + easy)}
          </Text>
        ) : (
          <View accessible accessibilityLabel={nextText} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="calendar" size={18} color={t.muted} />
            <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center', flexShrink: 1 }}>{nextText}</Text>
          </View>
        )}
        {run > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="flame" size={18} color={t.accent} />
            <Text style={{ color: t.accent, fontSize: 16, fontWeight: '800' }}>{S.streak(run)}</Text>
          </View>
        ) : null}
        <View style={{ height: 8 }} />
        <Button t={t} icon="chevronLeft" label={S.back} onPress={() => router.back()} />
        {canUndo ? <Button t={t} icon="undo" label={S.undo} quiet onPress={undo} /> : null}
      </View>
    );
  }

  const total = session.queue.length;
  const stacked = fontScale > 1.3;
  const caption = { color: t.muted, fontSize: 13, fontWeight: '700' as const, letterSpacing: 1 };

  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, gap: 16, flexGrow: 1 }}>
      {header}
      <View accessible accessibilityRole="progressbar" accessibilityLabel={S.progressSpoken} accessibilityValue={{ min: 0, max: total, now: session.pos + 1, text: S.progressValue(session.pos + 1, total) }}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: t.okTint, overflow: 'hidden' }}>
          <View style={{ height: 8, width: `${Math.round((session.pos / Math.max(1, total)) * 100)}%`, backgroundColor: t.accent, borderRadius: 4 }} />
        </View>
        <Text maxFontSizeMultiplier={1.5} style={{ color: t.muted, fontSize: 15, fontWeight: '700', ...numeric }}>{session.pos + 1} / {total}</Text>
      </View>

      <Pressable onPress={reveal} accessibilityRole="button" accessibilityLabel={shown ? S.cardAnsweredSpoken(current.front, current.back) : S.cardSpoken(current.front)}
        style={{ backgroundColor: t.card, borderRadius: 28, borderWidth: 1, borderColor: t.line, padding: 28, minHeight: 300, justifyContent: 'center', gap: 20 }}>
        <Text maxFontSizeMultiplier={1.5} style={caption}>{S.frontCaption.toLocaleUpperCase()}</Text>
        <Text maxFontSizeMultiplier={2} style={{ color: t.ink, fontSize: 32, lineHeight: 40, fontFamily: cardFont }}>{current.front}</Text>
        {shown ? (
          <>
            <View style={{ height: 1, backgroundColor: t.line }} />
            <Text maxFontSizeMultiplier={1.5} style={caption}>{S.answerCaption.toLocaleUpperCase()}</Text>
            <Text maxFontSizeMultiplier={2} style={{ color: t.accent, fontSize: 28, lineHeight: 36, fontFamily: cardFont }}>{current.back}</Text>
          </>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: 0.9 }}>
            <Icon name="reveal" size={18} color={t.muted} />
            <Text style={{ color: t.muted, fontSize: 15, flexShrink: 1 }}>{S.tapToShow}</Text>
          </View>
        )}
      </Pressable>

      {shown ? (
        <View style={{ flexDirection: stacked ? 'column' : 'row', gap: 10 }}>
          {GRADES.map((g) => {
            const look = gradeLook(g, t);
            const next = grade(current, g, today);
            const hint = g === 'again' ? S.againHint : S.intervalHint(next.interval);
            return (
              <Pressable key={g} onPress={() => answer(g)} accessibilityRole="button" accessibilityLabel={S.gradeSpoken(look.label, g === 'again' ? null : next.interval)}
                style={({ pressed }) => ({ flex: stacked ? undefined : 1, minHeight: 72, paddingHorizontal: 8, borderRadius: 20, backgroundColor: look.bg, alignItems: 'center', justifyContent: 'center', gap: 4, opacity: pressed ? 0.85 : 1 })}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Icon name={look.icon} size={18} color={look.fg} />
                  <Text style={{ color: look.fg, fontSize: 17, fontWeight: '800', fontFamily: display }}>{look.label}</Text>
                </View>
                <Text style={{ color: look.fg, fontSize: 13, fontWeight: '600', ...numeric }}>{hint}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : <Button t={t} icon="reveal" label={S.showAnswer} onPress={reveal} />}
    </ScrollView>
  );
}
