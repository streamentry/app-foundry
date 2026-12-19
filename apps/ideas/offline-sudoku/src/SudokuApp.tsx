import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  Text,
  View,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Storage from 'expo-sqlite/kv-store';
import { Icon, type IconName } from '@foundry/icons';
import { dayKey } from '@foundry/mobile-kit';
import { Board } from './Board';
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  addElapsed,
  bestTime,
  dailySeed,
  digitCounts,
  erase,
  formatTime,
  generatePuzzle,
  hasProgress,
  newGame,
  parseRecords,
  placeDigit,
  recordFor,
  restoreGame,
  revealHint,
  toggleNote,
  togglePause,
  undo,
  wrongCells,
  type Difficulty,
  type Game,
  type SolveRecord,
} from './domain';
import { dark, digitFont, light, type Ink } from './theme';

const GAME_KEY = 'gridwell.game.v1';
const RECORDS_KEY = 'gridwell.records.v1';
const UNREADABLE_GAME_KEY = 'gridwell.game.unreadable.v1';
const MAX_RECORDS = 500;

interface ToolProps {
  ink: Ink;
  icon: IconName;
  label: string;
  spoken: string;
  active?: boolean;
  disabled?: boolean;
  flex?: boolean;
  onPress: () => void;
}

function Tool({
  ink,
  icon,
  label,
  spoken,
  active = false,
  disabled = false,
  flex = false,
  onPress,
}: ToolProps) {
  const color = disabled ? ink.rule : active ? ink.onAccent : ink.graphite;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled, selected: active }}
      style={({ pressed }) => ({
        minWidth: flex ? 0 : 64,
        flex: flex ? 1 : undefined,
        minHeight: 52,
        paddingHorizontal: 6,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 3,
        backgroundColor: active ? ink.accent : pressed ? ink.peer : 'transparent',
      })}
    >
      <Icon name={icon} size={22} color={color} />
      <Text
        numberOfLines={1}
        style={{ color, fontSize: 12, fontWeight: '700', letterSpacing: 0.2 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

interface IconActionProps {
  ink: Ink;
  icon: IconName;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

function IconAction({ ink, icon, label, disabled = false, onPress }: IconActionProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? ink.peer : 'transparent',
        opacity: disabled ? 0.35 : 1,
      })}
    >
      <Icon name={icon} size={22} color={ink.accent} weight="semibold" />
    </Pressable>
  );
}

interface PrimaryButtonProps {
  ink: Ink;
  icon: IconName;
  label: string;
  spoken: string;
  onPress: () => void;
}

function PrimaryButton({ ink, icon, label, spoken, onPress }: PrimaryButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      style={({ pressed }) => ({
        minHeight: 48,
        paddingHorizontal: 20,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: ink.accent,
        opacity: pressed ? 0.82 : 1,
      })}
    >
      <Icon name={icon} size={19} color={ink.onAccent} weight="semibold" />
      <Text style={{ color: ink.onAccent, fontSize: 16, fontWeight: '800' }}>{label}</Text>
    </Pressable>
  );
}

export default function SudokuApp() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const boardSize = Math.min(width - 24, height * 0.52, 560);
  const cellSize = Math.floor((boardSize - 4) / 9);
  const gridPx = cellSize * 9 + 4;
  const [game, setGame] = useState<Game | null>(null);
  const [records, setRecords] = useState<SolveRecord[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [picking, setPicking] = useState(false);
  const loaded = useRef(false);

  const start = useCallback((seed: string, difficulty: Difficulty) => {
    setGame(newGame(generatePuzzle(seed, difficulty)));
    setSelected(null);
    setNotesMode(false);
    setPicking(false);
  }, []);

  // Restore the game in progress, or open today's puzzle on first launch.
  useEffect(() => {
    void Promise.all([Storage.getItem(GAME_KEY), Storage.getItem(RECORDS_KEY)]).then(
      ([rawGame, rawRecords]) => {
        setRecords(parseRecords(rawRecords));
        let restored: Game | null = null;
        try {
          restored = rawGame ? restoreGame(JSON.parse(rawGame)) : null;
        } catch {
          restored = null;
        }
        if (restored) setGame(restored);
        else {
          // Preserve an unreadable save instead of silently overwriting the only copy.
          if (rawGame) void Storage.setItem(UNREADABLE_GAME_KEY, rawGame);
          start(dailySeed(dayKey(new Date())), 'medium');
        }
        loaded.current = true;
      },
    );
  }, [start]);

  useEffect(() => {
    if (loaded.current && game) void Storage.setItem(GAME_KEY, JSON.stringify(game));
  }, [game]);

  // The clock runs only while the app is active and unpaused. Leaving the app pauses the puzzle.
  useEffect(() => {
    let last = Date.now();
    const tick = setInterval(() => {
      const now = Date.now();
      const delta = now - last;
      if (AppState.currentState === 'active' && delta > 0) {
        setGame((g) => (g ? addElapsed(g, delta) : g));
      }
      last = now;
    }, 1000);
    const subscription = AppState.addEventListener('change', (state) => {
      last = Date.now();
      if (state !== 'active') {
        setGame((g) => (g && g.completedAt === null && !g.paused ? togglePause(g) : g));
      }
    });
    return () => {
      clearInterval(tick);
      subscription.remove();
    };
  }, []);

  const finish = useCallback((next: Game) => {
    const record = recordFor(next);
    if (!record) return;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setRecords((old) => {
      const list = [record, ...old].slice(0, MAX_RECORDS);
      void Storage.setItem(RECORDS_KEY, JSON.stringify(list));
      return list;
    });
  }, []);

  const chooseCell = useCallback((cell: number) => {
    setSelected((current) => {
      if (current !== cell) void Haptics.selectionAsync();
      return cell;
    });
  }, []);

  const press = (digit: number) => {
    if (!game || selected === null || game.paused || game.completedAt !== null) return;
    const next = notesMode ? toggleNote(game, selected, digit) : placeDigit(game, selected, digit);
    if (next.completedAt && !game.completedAt) finish(next);
    setGame(next);
  };

  const requestStart = (seed: string, difficulty: Difficulty) => {
    const begin = () => {
      void Haptics.selectionAsync();
      start(seed, difficulty);
    };
    if (game && !game.completedAt && hasProgress(game)) {
      Alert.alert('Start new puzzle?', 'Your progress on this puzzle will be replaced.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Start', style: 'destructive', onPress: begin },
      ]);
    } else {
      begin();
    }
  };

  const toggleNotes = () => {
    void Haptics.selectionAsync();
    setNotesMode((value) => !value);
  };

  const pause = () => {
    if (!game || game.completedAt !== null) return;
    void Haptics.selectionAsync();
    setPicking(false);
    setGame(togglePause(game));
  };

  const hint = () => {
    if (!game || game.paused || game.completedAt !== null) return;
    const next = revealHint(game, selected);
    if (next === game) return;
    void Haptics.selectionAsync();
    if (next.completedAt && !game.completedAt) finish(next);
    setGame(next);
  };

  const wrong = useMemo(() => (game ? wrongCells(game) : new Set<number>()), [game]);
  const counts = useMemo(() => (game ? digitCounts(game) : []), [game]);

  if (!game) {
    const loadingInk = useColorScheme() === 'dark' ? dark : light;
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: loadingInk.paper,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
        }}
      >
        <Icon name="puzzle" size={44} color={loadingInk.faint} label="Gridwell" />
        <Text style={{ color: loadingInk.faint, fontSize: 16 }}>Opening puzzle…</Text>
      </SafeAreaView>
    );
  }

  const today = dailySeed(dayKey(new Date()));
  const isDaily = game.seed === today;
  const best = bestTime(records, game.difficulty);
  const done = game.completedAt !== null;
  const paused = game.paused;
  const padGap = 6;
  const padWidth = Math.floor((gridPx - padGap * 4) / 5);
  const eyebrow = (isDaily ? 'DAILY · ' : '') + DIFFICULTY_LABEL[game.difficulty].toUpperCase();

  const digitButton = (digit: number) => {
    const finished = (counts[digit] ?? 0) >= 9;
    const disabled = finished || selected === null;
    return (
      <Pressable
        key={digit}
        onPress={() => press(digit)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={
          (notesMode ? 'Note ' : 'Enter ') +
          digit +
          (finished ? ', all placed' : ', ' + (9 - (counts[digit] ?? 0)) + ' left')
        }
        accessibilityState={{ disabled }}
        style={({ pressed }) => ({
          width: padWidth,
          minHeight: 56,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? ink.same : ink.sheet,
          borderWidth: 1,
          borderColor: ink.rule,
          opacity: finished ? 0.32 : 1,
        })}
      >
        <Text
          allowFontScaling={false}
          style={{
            color: notesMode ? ink.faint : ink.pencil,
            fontFamily: digitFont,
            fontSize: notesMode ? 21 : 27,
          }}
        >
          {digit}
        </Text>
        <Text allowFontScaling={false} style={{ color: ink.faint, fontSize: 10, minHeight: 12 }}>
          {finished ? '' : 9 - (counts[digit] ?? 0)}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink.paper }}>
      <ScrollView
        contentContainerStyle={{
          alignItems: 'center',
          paddingHorizontal: 12,
          paddingBottom: 24,
          gap: 12,
        }}
      >
        <View
          style={{
            width: gridPx,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 6,
          }}
        >
          <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text
                numberOfLines={1}
                style={{ color: ink.faint, fontSize: 12, fontWeight: '700', letterSpacing: 1 }}
              >
                {eyebrow}
              </Text>
              {game.mistakes > 0 ? (
                <View
                  accessible
                  accessibilityLabel={
                    game.mistakes + (game.mistakes === 1 ? ' mistake' : ' mistakes')
                  }
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}
                >
                  <Icon name="warning" size={14} color={ink.wrong} />
                  <Text style={{ color: ink.wrong, fontSize: 13, fontWeight: '700' }}>
                    {game.mistakes}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              accessibilityLabel={'Time ' + formatTime(game.elapsedMs)}
              style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 32 }}
            >
              {formatTime(game.elapsedMs)}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {!done ? (
              <IconAction
                ink={ink}
                icon={paused ? 'play' : 'pause'}
                label={paused ? 'Resume puzzle' : 'Pause puzzle'}
                onPress={pause}
              />
            ) : null}
            <IconAction
              ink={ink}
              icon="chart"
              label="Solve history"
              onPress={() => router.push('/stats')}
            />
            <IconAction
              ink={ink}
              icon={picking ? 'close' : 'add'}
              label={picking ? 'Close new puzzle menu' : 'Start a new puzzle'}
              onPress={() => setPicking((value) => !value)}
            />
          </View>
        </View>

        {picking ? (
          <View
            style={{
              width: gridPx,
              backgroundColor: ink.sheet,
              borderWidth: 1,
              borderColor: ink.rule,
              borderRadius: 16,
              padding: 10,
              gap: 6,
            }}
          >
            <Text
              style={{
                color: ink.faint,
                fontSize: 12,
                fontWeight: '700',
                letterSpacing: 1,
                paddingHorizontal: 4,
              }}
            >
              NEW PUZZLE
            </Text>
            <Tool
              ink={ink}
              flex
              icon="calendar"
              label="Daily"
              spoken="Play today's daily puzzle"
              onPress={() => requestStart(today, 'medium')}
            />
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {DIFFICULTIES.map((difficulty) => (
                <Tool
                  key={difficulty}
                  ink={ink}
                  flex
                  icon="puzzle"
                  label={DIFFICULTY_LABEL[difficulty]}
                  spoken={'New ' + DIFFICULTY_LABEL[difficulty] + ' puzzle'}
                  onPress={() =>
                    requestStart(
                      'random-' +
                        Date.now().toString(36) +
                        '-' +
                        Math.random().toString(36).slice(2, 8),
                      difficulty,
                    )
                  }
                />
              ))}
            </View>
          </View>
        ) : null}

        {paused && !done ? (
          <View
            style={{
              width: gridPx,
              height: gridPx,
              borderWidth: 2,
              borderColor: ink.heavyRule,
              backgroundColor: ink.sheet,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12,
              padding: 20,
            }}
          >
            <Icon name="locked" size={38} color={ink.faint} label="Puzzle paused" />
            <Text style={{ color: ink.graphite, fontFamily: digitFont, fontSize: 26 }}>Paused</Text>
            <Text style={{ color: ink.faint, fontSize: 15 }}>
              {formatTime(game.elapsedMs)} stopped
            </Text>
            <View style={{ marginTop: 4 }}>
              <PrimaryButton
                ink={ink}
                icon="play"
                label="Resume"
                spoken="Resume puzzle"
                onPress={pause}
              />
            </View>
          </View>
        ) : (
          <Board
            game={game}
            ink={ink}
            size={boardSize}
            selected={selected}
            wrong={wrong}
            onSelect={chooseCell}
          />
        )}

        {done ? (
          <View
            accessibilityLiveRegion="polite"
            style={{
              width: gridPx,
              backgroundColor: ink.sheet,
              borderRadius: 16,
              padding: 16,
              gap: 6,
              borderWidth: 1,
              borderColor: ink.rule,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="done" size={24} color={ink.accent} />
              <Text style={{ color: ink.graphite, fontSize: 20, fontWeight: '700' }}>
                Solved in {formatTime(game.elapsedMs)}
              </Text>
            </View>
            <Text style={{ color: ink.faint, fontSize: 15 }}>
              {game.mistakes} {game.mistakes === 1 ? 'mistake' : 'mistakes'}
              {game.hints > 0 ? ' · ' + game.hints + (game.hints === 1 ? ' hint' : ' hints') : ''}
              {best !== null
                ? ' · best ' +
                  DIFFICULTY_LABEL[game.difficulty].toLowerCase() +
                  ' ' +
                  formatTime(best)
                : ''}
            </Text>
            <View style={{ flexDirection: 'row', marginTop: 6 }}>
              <PrimaryButton
                ink={ink}
                icon="add"
                label="New puzzle"
                spoken="Start a new puzzle"
                onPress={() => setPicking(true)}
              />
            </View>
          </View>
        ) : paused ? null : (
          <>
            <View style={{ width: gridPx, flexDirection: 'row', gap: 4 }}>
              <Tool
                ink={ink}
                flex
                icon="undo"
                label="Undo"
                spoken="Undo last move"
                disabled={game.history.length === 0}
                onPress={() => setGame(undo(game))}
              />
              <Tool
                ink={ink}
                flex
                icon="erase"
                label="Erase"
                spoken="Erase selected cell"
                disabled={selected === null}
                onPress={() => selected !== null && setGame(erase(game, selected))}
              />
              <Tool
                ink={ink}
                flex
                icon="pencil"
                label="Notes"
                spoken={notesMode ? 'Notes on' : 'Notes off'}
                active={notesMode}
                onPress={toggleNotes}
              />
              <Tool
                ink={ink}
                flex
                icon="hint"
                label="Hint"
                spoken="Reveal one correct digit"
                onPress={hint}
              />
            </View>
            <View style={{ width: gridPx, gap: padGap, alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', gap: padGap }}>
                {[1, 2, 3, 4, 5].map(digitButton)}
              </View>
              <View style={{ flexDirection: 'row', gap: padGap }}>
                {[6, 7, 8, 9].map(digitButton)}
              </View>
            </View>
            <Text style={{ color: ink.faint, fontSize: 14 }}>
              {selected === null
                ? 'Tap a square, then a number.'
                : notesMode
                  ? 'Tap numbers to pencil notes.'
                  : ''}
            </Text>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
