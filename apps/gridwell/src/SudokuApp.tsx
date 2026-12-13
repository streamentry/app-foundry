import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { Board } from './Board';
import { dayKey } from './dates';
import { DEMO_ENABLED, DEMO_RECORDS, demoGame, type DemoShot } from './demo';
import {
  DIFFICULTIES, DIFFICULTY_LABEL, addElapsed, bestTime, dailySeed, digitCounts, erase, formatTime, generatePuzzle,
  newGame, placeDigit, recordFor, toggleNote, undo, wrongCells, type Difficulty,
} from './domain';
import { hapticSelection, hapticSuccess } from './haptics';
import { addRecord, getGame, load, saveGame, setDemo, useStore } from './store';
import { dark, digitFont, light, type Ink } from './theme';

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
  const { width, height } = useWindowDimensions();
  const boardSize = Math.min(width - 24, height * 0.56, 600);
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

  useEffect(() => { void load(); }, []);

  // First launch (or an unreadable save): open today's puzzle.
  const shot: DemoShot | null = DEMO_ENABLED ? ((['mid', 'notes', 'solved', 'hard'] as const).find((s) => s === demo) ?? null) : null;

  useEffect(() => {
    if (ready && !game && !shot) start(dailySeed(dayKey(new Date())), 'medium');
  }, [ready, game, start, shot]);

  // Screenshot states, only in builds made with EXPO_PUBLIC_DEMO_SEED=1 and opened with ?demo=<shot>.
  useEffect(() => {
    if (!shot || !ready) return;
    setDemo(demoGame(shot), DEMO_RECORDS);
    setSelected(shot === 'solved' ? null : 40);
    setNotesMode(shot === 'notes');
  }, [shot, ready]);

  // The clock runs only while this screen is in front, the app is active and the puzzle is unsolved.
  useFocusEffect(useCallback(() => {
    if (shot) return undefined;
    let last = Date.now();
    const tick = setInterval(() => {
      const now = Date.now();
      const current = getGame();
      if (AppState.currentState === 'active' && current) {
        const next = addElapsed(current, now - last);
        if (next !== current) saveGame(next);
      }
      last = now;
    }, 1000);
    return () => clearInterval(tick);
  }, [shot]));

  const wrong = useMemo(() => (game && settings.showMistakes ? wrongCells(game) : new Set<number>()), [game, settings.showMistakes]);
  const counts = useMemo(() => (game ? digitCounts(game) : []), [game]);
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
  const cellSize = Math.floor((boardSize - 4) / 9);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.paper }}>
      <ScrollView contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 12, paddingBottom: 24, gap: 14 }}>
        <View style={{ width: boardSize, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingTop: 8 }}>
          <View>
            <Text style={{ color: ink.faint, fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>
              {(isDaily ? 'DAILY · ' : '') + DIFFICULTY_LABEL[game.difficulty].toUpperCase()}
            </Text>
            <Text accessibilityLabel={'Time ' + formatTime(game.elapsedMs)} style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 34 }}>
              {formatTime(game.elapsedMs)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            {settings.showMistakes ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 4 }}>
                <Icon name="warning" size={16} color={game.mistakes ? ink.wrong : ink.faint} />
                <Text style={{ color: game.mistakes ? ink.wrong : ink.faint, fontSize: 15 }}>{mistakesText(game.mistakes)}</Text>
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
            <Tool ink={ink} icon="calendar" label="Daily" spoken="Play today's daily puzzle" onPress={() => start(today, 'medium')} />
            {DIFFICULTIES.map((d) => (
              <Tool key={d} ink={ink} icon="puzzle" label={DIFFICULTY_LABEL[d]} spoken={'New ' + DIFFICULTY_LABEL[d] + ' puzzle'}
                onPress={() => start(randomSeed(), d)} />
            ))}
          </View>
        ) : null}

        <Board game={game} ink={ink} size={boardSize} selected={selected} wrong={wrong} onSelect={setSelected} />

        {done ? (
          <View accessibilityLiveRegion="polite" style={{ width: boardSize, backgroundColor: ink.sheet, borderRadius: 16, padding: 16, gap: 6, borderWidth: 1, borderColor: ink.rule }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="done" size={26} color={ink.accent} />
              <Text style={{ color: ink.graphite, fontSize: 22, fontWeight: '700' }}>Solved in {formatTime(game.elapsedMs)}</Text>
            </View>
            <Text style={{ color: ink.faint, fontSize: 15 }}>
              {mistakesText(game.mistakes)}
              {best !== null ? ' · best ' + DIFFICULTY_LABEL[game.difficulty].toLowerCase() + ' ' + formatTime(best) : ''}
            </Text>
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
                    <Text allowFontScaling={false} style={{ color: notesMode ? ink.faint : ink.pencil, fontFamily: digitFont, fontSize: notesMode ? 24 : 30 }}>{d}</Text>
                    <Text allowFontScaling={false} style={{ color: ink.faint, fontSize: 11 }}>{finished ? ' ' : left}</Text>
                  </Pressable>
                );
              })}
            </View>
            {selected === null ? <Text style={{ color: ink.faint, fontSize: 15 }}>Tap a square, then a number.</Text> : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
