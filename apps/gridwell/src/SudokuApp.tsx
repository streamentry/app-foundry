import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Pressable, ScrollView, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { Board } from './Board';
import { repeatCells } from './conflicts';
import { isNewBest } from './best';
import { launchPlan } from './launch';
import { spokenTime, mistakesLabel } from './spoken';
import { dayKey } from './dates';
import { DEMO_RECORDS, demoGame, demoRoute, demoShot } from './demo';
import {
  DIFFICULTIES, DIFFICULTY_LABEL, addElapsed, bestTime, dailySeed, digitCounts, erase, formatTime, generatePuzzle,
  newGame, placeDigit, recordFor, toggleNote, undo, wrongCells, type Difficulty,
} from './domain';
import { hapticSelection, hapticSuccess } from './haptics';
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
const mistakesText = (n: number) => `${n} ${n === 1 ? 'mistake' : 'mistakes'}`;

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

  const start = useCallback((seed: string, difficulty: Difficulty) => {
    saveGame(newGame(generatePuzzle(seed, difficulty)));
    setSelected(null);
    setNotesMode(false);
    setPicking(false);
  }, []);

  /** Starting over discards an unfinished puzzle, so ask first when there is progress to lose. */
  const confirmStart = (seed: string, difficulty: Difficulty) => {
    const current = getGame();
    if (!current || current.completedAt || current.history.length === 0) { start(seed, difficulty); return; }
    Alert.alert('Start a new puzzle?', 'Your current puzzle and its time will be lost.', [
      { text: 'Keep playing', style: 'cancel' },
      { text: 'New puzzle', style: 'destructive', onPress: () => start(seed, difficulty) },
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

  // The clock runs only while this screen is in front, the app is active and the puzzle is unsolved.
  useFocusEffect(useCallback(() => {
    if (shot) return undefined;
    let last = Date.now();
    let ticks = 0;
    const tick = setInterval(() => {
      const now = Date.now();
      const current = getGame();
      if (AppState.currentState === 'active' && current) {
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
              {(isDaily ? 'DAILY · ' : '') + DIFFICULTY_LABEL[game.difficulty].toUpperCase()}
            </Text>
            <Text maxFontSizeMultiplier={1.5} accessibilityLabel={'Time ' + spokenTime(game.elapsedMs)} style={{ color: ink.graphite, ...digitText, fontSize: 34 }}>
              {formatTime(game.elapsedMs)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            {settings.showMistakes ? (
              <View accessible accessibilityLabel={mistakesLabel(game.mistakes)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 4 }}>
                <Icon name="warning" size={16} color={game.mistakes ? ink.wrong : ink.faint} />
                <Text maxFontSizeMultiplier={1.5} style={{ color: game.mistakes ? ink.wrong : ink.faint, fontSize: 15 }}>
                  {compact ? String(game.mistakes) : mistakesText(game.mistakes)}
                </Text>
              </View>
            ) : null}
            <Pressable onPress={() => setPicking((v) => !v)} accessibilityRole="button" accessibilityLabel={picking ? 'Close new puzzle options' : 'Start a new puzzle'}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={picking ? 'close' : 'add'} size={24} color={ink.accent} />
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} accessibilityRole="button" accessibilityLabel="Settings and statistics"
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="settings" size={22} color={ink.accent} />
            </Pressable>
          </View>
        </View>

        {picking ? (
          <View style={{ width: boardSize, flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Tool ink={ink} icon="calendar" label="Daily" spoken="Play today's daily puzzle" onPress={() => confirmStart(today, 'medium')} />
            {DIFFICULTIES.map((d) => (
              <Tool key={d} ink={ink} icon="puzzle" label={DIFFICULTY_LABEL[d]} spoken={'New ' + DIFFICULTY_LABEL[d] + ' puzzle'}
                onPress={() => confirmStart(randomSeed(), d)} />
            ))}
          </View>
        ) : null}

        <Board game={game} ink={ink} size={boardSize} selected={selected} wrong={wrong} onSelect={setSelected} />

        {done ? (
          <View accessibilityLiveRegion="polite" style={{ width: boardSize, backgroundColor: ink.sheet, borderRadius: 16, padding: 16, gap: 6, borderWidth: 1, borderColor: ink.rule }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="done" size={26} color={ink.accent} />
              <Text accessibilityLabel={'Solved in ' + spokenTime(game.elapsedMs)} style={{ color: ink.graphite, fontSize: 22, fontWeight: '700' }}>Solved in {formatTime(game.elapsedMs)}</Text>
            </View>
            <Text accessibilityLabel={mistakesLabel(game.mistakes) + (best !== null ? ', best ' + DIFFICULTY_LABEL[game.difficulty].toLowerCase() + ' ' + spokenTime(best) : '')}
              style={{ color: ink.faint, fontSize: 15 }}>
              {mistakesText(game.mistakes)}
              {best !== null ? ' · best ' + DIFFICULTY_LABEL[game.difficulty].toLowerCase() + ' ' + formatTime(best) : ''}
            </Text>
            {newBest ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="done" size={16} color={ink.pencil} />
                <Text style={{ color: ink.pencil, fontSize: 15, fontWeight: '700' }}>New best</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', marginTop: 4 }}>
              <Tool ink={ink} icon="add" label="New puzzle" spoken="Start a new puzzle" active onPress={() => setPicking(true)} />
            </View>
          </View>
        ) : (
          <>
            <View style={{ width: boardSize, flexDirection: 'row', justifyContent: 'space-around' }}>
              <Tool ink={ink} icon="undo" label="Undo" spoken="Undo last move" disabled={game.history.length === 0} onPress={() => saveGame(undo(game))} />
              <Tool ink={ink} icon="erase" label="Erase" spoken="Erase selected square" disabled={selected === null || game.givens[selected] !== 0}
                onPress={() => selected !== null && saveGame(erase(game, selected))} />
              <Tool ink={ink} icon="pencil" label="Notes" spoken={notesMode ? 'Notes on' : 'Notes off'} active={notesMode}
                onPress={() => { hapticSelection(); setNotesMode((v) => !v); }} />
            </View>
            <View style={{ width: boardSize, flexDirection: 'row', justifyContent: 'space-between' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
                const left = 9 - (counts[d] ?? 0);
                const finished = left <= 0;
                const off = finished || selected === null;
                return (
                  <Pressable
                    key={d} onPress={() => press(d)} disabled={off} accessibilityRole="button"
                    accessibilityLabel={(notesMode ? 'Note ' : 'Enter ') + d + (finished ? ', all placed' : ', ' + left + ' left')}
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
              <Text accessibilityLiveRegion="polite" style={{ color: ink.wrong, fontSize: 15 }}>The grid is full but something repeats. Check rows, columns and boxes.</Text>
            ) : selected === null ? <Text style={{ color: ink.faint, fontSize: 15 }}>Tap a square, then a number.</Text> : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
