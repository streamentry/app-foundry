import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AccessibilityInfo, AppState, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { cancelEndAlert, scheduleEndAlert } from '../src/alerts';
import { releaseBell, ring } from '../src/bell';
import { review } from '../src/review';
import { COLUMN } from '../src/ui';
import { formatClock, formatMinutes, intervalMarks, makeEntry, pause, progress, resume, sat, secondsLeft, startTimer, tick, todayKey, type Timer } from '../src/domain';
import { BEADS, beadPositions, bellIsLate, litBeads } from '../src/dial';
import { hapticSuccess } from '../src/haptics';
import { addEntry, getSettings } from '../src/store';
import { display, numeric, ui, useTone } from '../src/theme';

const newId = () => 's-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const SIZE = 280;
const POS = beadPositions(SIZE, 6);

export default function SessionScreen() {
  useKeepAwake();
  const t = useTone();
  const router = useRouter();
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const settings = useRef(getSettings()).current;
  const [timer, setTimer] = useState<Timer>(() => {
    const s = startTimer(Date.now(), settings.minutes, demo === '1' ? 0 : settings.prepSeconds);
    return demo === '1' ? { ...s, endAt: Date.now() + (settings.minutes * 60 - 372) * 1000 } : s;
  });
  const [now, setNow] = useState(() => Date.now());
  const alertId = useRef<string | null>(null);
  const saved = useRef(false);
  const marks = useRef(intervalMarks(timer.totalSeconds, settings.intervalMinutes));
  const nextMark = useRef(0);
  const startedBell = useRef(false);
  const announced = useRef<string>('');

  const scheduleAlert = async (t0: Timer, at: number) => {
    await cancelEndAlert(alertId.current);
    alertId.current = settings.lockAlert ? await scheduleEndAlert(secondsLeft(t0, at) + (t0.phase === 'prep' ? t0.totalSeconds : 0)) : null;
  };

  useEffect(() => {
    void scheduleAlert(timer, Date.now());
    return () => { void cancelEndAlert(alertId.current); releaseBell(); };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const at = Date.now();
      setNow(at);
      setTimer((cur) => tick(cur, at));
    }, 250);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { const at = Date.now(); setNow(at); setTimer((cur) => tick(cur, at)); } });
    return () => { clearInterval(id); sub.remove(); };
  }, []);

  // Bells and saving react to phase and elapsed time, not to taps.
  useEffect(() => {
    if (timer.phase === 'running' && !startedBell.current) {
      startedBell.current = true;
      if (settings.startBell && timer.prepSeconds >= 0 && demo !== '1') { hapticSuccess(); void ring(); }
    }
    if (timer.phase === 'running') {
      const elapsed = sat(timer, now);
      while (nextMark.current < marks.current.length && elapsed >= (marks.current[nextMark.current] ?? Infinity)) { nextMark.current++; void ring(); }
    }
    if (timer.phase === 'done' && !saved.current) {
      saved.current = true;
      if (settings.endBell && !bellIsLate(timer.endAt, Date.now())) { hapticSuccess(); void ring(); }
      const e = makeEntry(newId(), todayKey(), timer.totalSeconds, true);
      if (e) {
        addEntry(e);
        // Only a sit that ran to its end counts; the request waits for the home screen.
        if (demo !== '1') review.completed();
      }
    }
  }, [timer, now, settings, demo]);

  const finish = () => {
    if (!saved.current) {
      saved.current = true;
      const e = makeEntry(newId(), todayKey(), sat(timer, Date.now()), false);
      if (e) addEntry(e);
    }
    void cancelEndAlert(alertId.current);
    router.back();
  };
  const endEarly = () => {
    if (timer.phase === 'done') { router.back(); return; }
    Alert.alert('End this sit?', sat(timer, Date.now()) >= 30 ? 'The time you have sat is saved.' : 'It is too short to save.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'End', style: 'destructive', onPress: finish },
    ]);
  };
  const toggle = () => {
    const at = Date.now();
    const next = timer.phase === 'paused' ? resume(timer, at) : pause(timer, at);
    setTimer(next);
    setNow(at);
    void scheduleAlert(next, at);
  };

  const left = secondsLeft(timer, now);
  const prep = timer.phase === 'prep' || (timer.phase === 'paused' && timer.resumePhase === 'prep');
  const done = timer.phase === 'done';
  const p = progress(timer, now);
  const label = done ? 'Complete' : prep ? 'Settle in' : timer.phase === 'paused' ? 'Paused' : 'Sitting';
  const lit = done ? BEADS : prep ? 0 : litBeads(p);

  // Spoken phase changes only (no ticks); "Settle in" stays silent.
  useEffect(() => {
    const message = done ? `Complete. ${formatMinutes(timer.totalSeconds / 60)} sat` : label === 'Sitting' ? 'Sitting' : label === 'Paused' ? 'Paused' : '';
    if (message && message !== announced.current) {
      announced.current = message;
      AccessibilityInfo.announceForAccessibility(message);
    }
  }, [label, done, timer.totalSeconds]);

  const beads = useMemo(() => POS.map((pt, i) => (
    <View key={i} style={{ position: 'absolute', left: pt.x - 3, top: pt.y - 3, width: 6, height: 6, borderRadius: 3, backgroundColor: i < lit ? t.ring : t.card }} />
  )), [lit, t.ring, t.card]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ ...COLUMN, flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28, padding: 24 }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.6} style={{ color: t.muted, fontSize: 18, fontFamily: display, letterSpacing: 1 }}>{label}</Text>

        <View accessible accessibilityRole="timer" accessibilityLabel={`${label}. ${formatClock(left)} ${prep ? 'before the sit starts' : 'left'}`} style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: 12, borderColor: t.ringTrack, backgroundColor: t.card }} />
          <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', width: SIZE, height: SIZE }}>
            {beads}
          </View>
          {done ? <Icon name="done" size={88} color={t.accent} /> : (
            <Text maxFontSizeMultiplier={1.3} adjustsFontSizeToFit numberOfLines={1} style={{ color: t.ink, fontSize: 64, fontWeight: '300', ...numeric }}>{formatClock(left)}</Text>
          )}
        </View>

        <Text maxFontSizeMultiplier={1.6} style={{ color: t.muted, fontSize: 16, fontFamily: ui }}>{done ? `${formatMinutes(timer.totalSeconds / 60)} sat` : prep ? `Then ${formatMinutes(timer.totalSeconds / 60)}` : `of ${formatMinutes(timer.totalSeconds / 60)}`}</Text>

        <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center', minHeight: 72 }}>
          {done ? (
            <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Done"
              style={{ minHeight: 56, minWidth: 160, borderRadius: 28, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
              <Icon name="done" size={20} color={t.onAccent} />
              <Text style={{ color: t.onAccent, fontSize: 18, fontWeight: '700', fontFamily: ui }}>Done</Text>
            </Pressable>
          ) : (
            <>
              <Pressable onPress={endEarly} accessibilityRole="button" accessibilityLabel="End sit"
                style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: t.card, borderWidth: 1, borderColor: t.line, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="stop" size={24} color={t.warn} />
              </Pressable>
              <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={timer.phase === 'paused' ? 'Resume' : 'Pause'}
                style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: t.accent, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={timer.phase === 'paused' ? 'play' : 'pause'} size={32} color={t.onAccent} />
              </Pressable>
            </>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

