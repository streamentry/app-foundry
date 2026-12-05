import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { saveReading } from '../src/data/repository';
import { newId } from '../src/domain/dates';
import { orderedPoints, recordReading } from '../src/domain/drying';
import { formatTenths, parseTenths } from '../src/domain/model';
import { deviceDecimalSeparator, localizeNumberText } from '../src/domain/decimalInput';

import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Missing, Screen } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics';
import { fonts, MIN_TARGET, space, tabular, useDryTheme } from '../src/ui/theme';
import { useAction } from '../src/ui/useAction';
import { displayTenths } from '../src/ui/numbers';

const SEP = deviceDecimalSeparator();

const SLIDE_MS = 180;

/** Slides the next point in. With reduced motion on, the swap is instant. */
function useStepMotion(step: number): { opacity: Animated.Value; translateX: Animated.Value } {
  const opacity = useRef(new Animated.Value(1)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!live || reduce || step === 0) return;
      opacity.setValue(0);
      translateX.setValue(32);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: SLIDE_MS, useNativeDriver: true }),
        Animated.timing(translateX, { toValue: 0, duration: SLIDE_MS, useNativeDriver: true }),
      ]).start();
    }).catch(() => undefined);
    return () => { live = false; };
  }, [step, opacity, translateX]);
  return { opacity, translateX };
}

export default function Readings() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const { summaries, readings, today, refresh } = useRecords();
  const { p } = useDryTheme();
  const summary = summaries.find((s) => s.job.id === jobId);
  const order = summary ? orderedPoints(summary) : [];
  const [step, setStep] = useState(0);
  const [value, setValue] = useState<string | null>(null);
  const { error, setError, busy, run } = useAction();
  const motion = useStepMotion(step);

  const point = order[step];
  if (!summary || !point) return <Missing what="job or point" onClose={() => router.back()} />;
  const room = summary.rooms.find((r) => r.room.id === point.roomId)?.room.name ?? '';
  const own = readings.filter((r) => r.pointId === point.id).sort((a, b) => a.date.localeCompare(b.date));
  const todays = own.find((r) => r.date === today);
  const previous = [...own].reverse().find((r) => r.date !== today);
  const text = value ?? (todays ? formatTenths(todays.tenths, SEP) : '');
  const last = step === order.length - 1;

  const advance = () => {
    setValue(null);
    setError(null);
    if (last) router.back();
    else setStep(step + 1);
  };

  const saveAndNext = async () => {
    const ok = await run(async () => {
      const tenths = parseTenths(text, SEP);
      if (tenths === null) throw new RangeError('Enter the meter reading, or skip this point.');
      await saveReading(recordReading(readings, { jobId: point.jobId, pointId: point.id, date: today, tenths }, today, new Date().toISOString(), newId('rd')));
      await refresh();
    });
    if (!ok) return;
    if (last) hapticSuccess();
    advance();
  };

  const goal = point.goalTenths === null ? 'no goal set' : `goal ${displayTenths(point.goalTenths)}`;
  return (
    <Screen>
      <Text accessibilityRole="header" style={[styles.count, tabular, { color: p.accent }]}>{`Point ${step + 1} of ${order.length} · ${today}`}</Text>
      <Animated.View style={{ opacity: motion.opacity, transform: [{ translateX: motion.translateX }] }}>
        <Text style={[styles.room, { color: p.muted }]}>{room}</Text>
        <Text style={[styles.name, { color: p.ink }]}>{point.location ? `${point.material} · ${point.location}` : point.material}</Text>
        <View style={[styles.entry, { backgroundColor: p.well }]}>
          <TextInput
            key={point.id}
            accessibilityLabel={`Reading for ${point.material}, mode ${point.mode}`}
            value={text}
            onChangeText={setValue}
            keyboardType="decimal-pad"
            placeholder={localizeNumberText('0.0', SEP)}
            placeholderTextColor={p.muted}
            maxLength={7}
            autoFocus
            selectTextOnFocus
            style={[styles.input, tabular, { color: p.ink }]}
          />
          <Text style={[styles.mode, { color: p.muted }]}>{point.mode}</Text>
        </View>
        <Body muted>
          {previous ? `Previous ${displayTenths(previous.tenths)} on ${previous.date}` : 'No earlier reading'} · {goal}
          {todays ? '. Already read today: saving changes it and keeps the first value.' : ''}
        </Body>
      </Animated.View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Button label={last ? 'Save and finish' : 'Save and next point'} onPress={() => void saveAndNext()} disabled={busy} />
      <Button kind="quiet" label={last ? 'Skip and finish' : 'Skip this point'} onPress={advance} disabled={busy}
        hint="Leaves this point as not read today" />
      {step > 0 ? <Button kind="quiet" label="Previous point" onPress={() => { setValue(null); setError(null); setStep(step - 1); }} disabled={busy} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  count: { fontFamily: fonts.display, fontSize: 15, fontWeight: '700', marginBottom: space.s },
  room: { fontFamily: fonts.body, fontSize: 16 },
  name: { fontFamily: fonts.display, fontSize: 26, fontWeight: '800', marginBottom: space.l },
  entry: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, paddingHorizontal: space.l, marginBottom: space.m, minHeight: 96 },
  input: { flex: 1, minHeight: MIN_TARGET + 40, fontFamily: fonts.display, fontSize: 56, fontWeight: '700' },
  mode: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700' },
});
