import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { Board } from './Board';
import { repeatCells } from './conflicts';
import { isNewBest } from './best';
import { launchPlan } from './launch';
import { spokenDuration, t } from './i18n';
import { dayKey } from './dates';
import { DEMO_RECORDS, demoGame, demoRoute, demoShot } from './demo';
import {
  DIFFICULTIES, addElapsed, bestTime, dailySeed, digitCounts, erase, formatTime, generatePuzzle,
  newGame, placeDigit, recordFor, toggleNote, undo, wrongCells, type Difficulty,
} from './domain';
import { hapticSelection, hapticSuccess } from './haptics';
import { review } from './review';
import { addRecord, flushGame, getGame, load, saveGame, setDemo, useStore } from './store';
import { dark, digitText, light, type Ink } from './theme';

interface ToolProps { ink: Ink; icon: IconName; label: string; spoken: string; active?: boolean; disabled?: boolean; onPress: () => void }

export function Tool({ ink, icon, label, spoken, active = false, disabled = false, onPress }: ToolProps) {
  const color = disabled ? ink.rule : active ? ink.onAccent : ink.graphite;
  return (
    <Pressable
      onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={spoken}
      accessibilityState={{ disabled, selected: active }}
      style={({ pressed }) => ({
        minWidth: 72, minHeight: 52, paddingHorizontal: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 2,
        backgroundColor: active ? ink.accent : pressed ? ink.peer : 'transparent',
      })}
    >
      <Icon name={icon} size={22} color={color} />
      <Text style={{ color, fontSize: 13, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

const randomSeed = () => 'random-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);

export default function SudokuApp() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const router = useRouter();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const { width, height, fontScale } = useWindowDimensions();
  const compact = fontScale > 1.3;
  const boardSize = Math.min(width - 24, height * 0.58, 720);
  const { ready, game, records, settings } = useStore();
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [picking, setPicking] = useState(false);
  // Pause is screen state only: it hides the grid and freezes the clock; a relaunch resumes play as before.
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;
  // True from the moment a puzzle is solved until the player starts another or leaves this screen.
  const idleAfterSolve = useRef(false);
  useFocusEffect(useCallback(() => () => { idleAfterSolve.current = false; }, []));

  const start = useCallback((seed: string, difficulty: Difficulty) => {
    idleAfterSolve.current = false;
    saveGame(newGame(generatePuzzle(seed, difficulty)));
    setSelected(null);
    setNotesMode(false);
    setPicking(false);
    setPaused(false);
  }, []);

  /** Starting over discards an unfinished puzzle, so ask first when there is progress to lose. */
  const confirmStart = (seed: string, difficulty: Difficulty) => {
    const current = getGame();
    if (!current || current.completedAt || current.history.length === 0) { start(seed, difficulty); return; }
    Alert.alert(t.confirmTitle, t.confirmBody, [
      { text: t.keepPlaying, style: 'cancel' },
      { text: t.confirmNew, style: 'destructive', onPress: () => start(seed, difficulty) },
    ]);
  };

  useEffect(() => { void load(); }, []);

  // Launch routing runs once, the first time saved data is ready: resume the saved game or open today's daily.
  const shot = demoShot(demo);
  const launched = useRef(false);

  useEffect(() => {
    if (!ready || shot || launched.current) return;
    launched.current = true;
    const todaySeed = dailySeed(dayKey(new Date()));
    if (launchPlan(game, todaySeed, records) === 'startDaily') start(todaySeed, 'medium');
  }, [ready, game, records, start, shot]);

  // Screenshot states, only in builds made with EXPO_PUBLIC_DEMO_SEED=1 and opened with ?demo=<shot>.
  useEffect(() => {
    if (!shot || !ready) return;
    setDemo(demoGame(shot), DEMO_RECORDS);
    setSelected(shot === 'solved' ? null : 40);
    setNotesMode(shot === 'notes');
    const route = demoRoute();
    if (route) router.push(route);
  }, [shot, ready, router]);

  // The clock runs only while this screen is in front, the app is active, play is not paused and the puzzle is unsolved.
  useFocusEffect(useCallback(() => {
    if (shot) return undefined;
    let last = Date.now();
    let ticks = 0;
    const tick = setInterval(() => {
      const now = Date.now();
      const current = getGame();
      if (AppState.currentState === 'active' && !pausedRef.current && current) {
        const next = addElapsed(current, now - last);
        if (next !== current) saveGame(next, ++ticks % 15 === 0);
      }
      last = now;
    }, 1000);
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') flushGame(); });
    return () => { clearInterval(tick); sub.remove(); flushGame(); };
  }, [shot]));

  const wrong = useMemo(() => {
    if (!game) return new Set<number>();
    return settings.showMistakes ? wrongCells(game) : repeatCells(game.givens, game.values);
  }, [game, settings.showMistakes]);
  const counts = useMemo(() => (game ? digitCounts(game, settings.showMistakes) : []), [game, settings.showMistakes]);
  if (!game) return <SafeAreaView style={{ flex: 1, backgroundColor: ink.paper }} />;

  const press = (digit: number) => {
    if (selected === null) return;
    const next = notesMode ? toggleNote(game, selected, digit) : placeDigit(game, selected, digit);
    if (next === game) return;
    saveGame(next);
    if (next.completedAt && !game.completedAt) {
      const record = recordFor(next);
      if (record) addRecord(record);
      hapticSuccess();
      setSelected(null);
      idleAfterSolve.current = true;
      review.completed();
      review.atRest(() => idleAfterSolve.current);
    }
  };

  const today = dailySeed(dayKey(new Date()));
  const isDaily = game.seed.startsWith('daily-');
  const best = bestTime(records, game.difficulty);
  const done = game.completedAt !== null;
  const newBest = done && isNewBest(records, recordFor(game));
  const cellSize = Math.floor((boardSize - 4) / 9);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.paper }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 12, paddingBottom: 24, gap: 14 }}>
        <View style={{ width: boardSize, flexDirection: 'row', flexWrap: 'wrap', rowGap: 4, alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 8 }}>
          <View>
            <Text maxFontSizeMultiplier={1.5} style={{ color: ink.faint, fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>
              {((isDaily ? t.daily + ' · ' : '') + t.level[game.difficulty]).toLocaleUpperCase()}
            </Text>
            <Text maxFontSizeMultiplier={1.5} accessibilityLabel={t.timeLabel(spokenDuration(game.elapsedMs))} style={{ color: ink.graphite, ...digitText, fontSize: 34 }}>
              {formatTime(game.elapsedMs)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            {settings.showMistakes ? (
              <View accessible accessibilityLabel={t.mistakesSpoken(game.mistakes)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 4 }}>
                <Icon name="warning" size={16} color={game.mistakes ? ink.wrong : ink.faint} />
                <Text maxFontSizeMultiplier={1.5} style={{ color: game.mistakes ? ink.wrong : ink.faint, fontSize: 15 }}>
                  {compact ? String(game.mistakes) : t.mistakesCount(game.mistakes)}
                </Text>
              </View>
            ) : null}
            <Pressable onPress={() => setPicking((v) => !v)} accessibilityRole="button" accessibilityLabel={picking ? t.closeNewPuzzle : t.openNewPuzzle}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={picking ? 'close' : 'add'} size={24} color={ink.accent} />
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel={t.openSettings}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="settings" size={22} color={ink.accent} />
            </Pressable>
          </View>
        </View>

        {picking ? (
          <View style={{ width: boardSize, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Tool ink={ink} icon="calendar" label={t.dailyButton} spoken={t.dailySpoken} onPress={() => confirmStart(today, 'medium')} />
            {DIFFICULTIES.map((d) => (
              <Tool key={d} ink={ink} icon="puzzle" label={t.level[d]} spoken={t.newLevelSpoken(t.level[d])}
                onPress={() => confirmStart(randomSeed(), d)} />
            ))}
          </View>
        ) : null}

        {paused && !done ? (
          <View style={{ width: cellSize * 9 + 4, height: cellSize * 9 + 4, borderWidth: 2, borderColor: ink.heavyRule, backgroundColor: ink.sheet,
            alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 }}>
            <Icon name="pause" size={44} color={ink.faint} />
            <Text accessibilityRole="header" style={{ color: ink.graphite, fontSize: 22, fontWeight: '700' }}>{t.paused}</Text>
            <Tool ink={ink} icon="play" label={t.resume} spoken={t.resumeSpoken} active onPress={() => setPaused(false)} />
          </View>
        ) : (
          <Board game={game} ink={ink} size={boardSize} selected={selected} wrong={wrong} onSelect={setSelected} />
        )}

        {done ? (
          <View accessibilityLiveRegion="polite" style={{ width: boardSize, backgroundColor: ink.sheet, borderRadius: 16, padding: 16, gap: 6, borderWidth: 1, borderColor: ink.rule }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="done" size={26} color={ink.accent} />
              <Text accessibilityLabel={t.solvedIn(spokenDuration(game.elapsedMs))} style={{ flexShrink: 1, color: ink.graphite, fontSize: 22, fontWeight: '700' }}>{t.solvedIn(formatTime(game.elapsedMs))}</Text>
            </View>
            <Text accessibilityLabel={t.mistakesSpoken(game.mistakes) + (best !== null ? ', ' + t.bestFor(t.level[game.difficulty], spokenDuration(best)) : '')}
              style={{ color: ink.faint, fontSize: 15 }}>
              {t.mistakesCount(game.mistakes)}
              {best !== null ? ' · ' + t.bestFor(t.level[game.difficulty], formatTime(best)) : ''}
            </Text>
            {newBest ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="done" size={16} color={ink.pencil} />
                <Text style={{ color: ink.pencil, fontSize: 15, fontWeight: '700' }}>{t.newBest}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', marginTop: 4 }}>
              <Tool ink={ink} icon="add" label={t.newPuzzle} spoken={t.newPuzzleSpoken} active onPress={() => setPicking(true)} />
            </View>
          </View>
        ) : paused ? null : (
          <>
            <View style={{ width: boardSize, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around' }}>
              <Tool ink={ink} icon="undo" label={t.undo} spoken={t.undoSpoken} disabled={game.history.length === 0} onPress={() => saveGame(undo(game))} />
              <Tool ink={ink} icon="erase" label={t.erase} spoken={t.eraseSpoken} disabled={selected === null || game.givens[selected] !== 0}
                onPress={() => selected !== null && saveGame(erase(game, selected))} />
              <Tool ink={ink} icon="pencil" label={t.notes} spoken={notesMode ? t.notesOn : t.notesOff} active={notesMode}
                onPress={() => { hapticSelection(); setNotesMode((v) => !v); }} />
              <Tool ink={ink} icon="pause" label={t.pause} spoken={t.pauseSpoken} onPress={() => { flushGame(); setPicking(false); setPaused(true); }} />
            </View>
            <View style={{ width: boardSize, flexDirection: 'row', direction: 'ltr', justifyContent: 'space-between' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                const left = 9 - (counts[d] ?? 0);
                const finished = left <= 0;
                const off = finished || selected === null;
                return (
                  <Pressable
                    key={d} onPress={() => press(d)} disabled={off} accessibilityRole="button"
                    accessibilityLabel={t.padKey(d, notesMode, left)}
                    accessibilityState={{ disabled: off }}
                    style={({ pressed }) => ({
                      width: cellSize - 2, minHeight: 64, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
                      backgroundColor: pressed ? ink.same : ink.sheet, borderWidth: 1, borderColor: ink.rule, opacity: finished ? 0.35 : 1,
                    })}
                  >
                    <Text allowFontScaling={false} style={{ color: notesMode ? ink.faint : ink.pencil, ...digitText, fontSize: notesMode ? 24 : 30 }}>{d}</Text>
                    <Text allowFontScaling={false} style={{ color: ink.faint, fontSize: 11 }}>{finished ? ' ' : left}</Text>
                  </Pressable>
                );
              })}
            </View>
            {game.values.every((v) => v !== 0) ? (
              <Text accessibilityLiveRegion="polite" style={{ color: ink.wrong, fontSize: 15 }}>{t.fullButWrong}</Text>
            ) : selected === null ? <Text style={{ color: ink.faint, fontSize: 15 }}>{t.tapHint}</Text> : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
