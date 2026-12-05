import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { activeSegment, elapsedSeconds, type Session } from '../domain/index.ts';
import { Dial } from './Dial';
import { count, formatClock, plural } from './format';
import { hapticSelection } from './haptics';
import { Legend } from './Legend';
import { useReduceMotion } from './motion';
import { space, tabular, useUnitTheme } from './theme';
import { useNow } from './useNow';
import { useTimerModel } from './useTimerModel';

/** The first screen's dial: timed minutes over units for the session in progress, live while it runs. */
export function TodayDial({ session }: { session: Session | null }) {
  const { p } = useUnitTheme();
  const reduce = useReduceMotion();
  const { width, fontScale } = useWindowDimensions();
  const running = session?.status === 'running';
  const now = useNow(running, reduce ? 60_000 : 1000);
  const { dial, units, tintOfSegment, tintOfCode } = useTimerModel(session, now);
  const big = fontScale > 1.35;
  const size = Math.max(160, Math.min(big ? 200 : 260, width - 64));
  const [pulseKey, setPulseKey] = useState(0);
  const past = useRef(dial.pastThreshold);
  useEffect(() => {
    if (dial.pastThreshold && !past.current && running) {
      hapticSelection();
      setPulseKey((k) => k + 1);
    }
    past.current = dial.pastThreshold;
  }, [dial.pastThreshold, running]);

  const minutesText = count(units.timedMinutes);
  const unitsText = plural(units.totalUnits, 'unit', 'units');
  const label = `${units.timedMinutes} timed minutes, ${units.totalUnits} units, lap ${dial.lap}`;
  const seg = session ? activeSegment(session) : null;
  return (
    <View style={styles.wrap}>
      <Dial
        state={dial} tintOf={tintOfSegment} size={size} minutes={units.timedMinutes} units={units.totalUnits}
        minutesText={minutesText} unitsText={unitsText} figuresOutside={big} label={label} pulseKey={pulseKey}
      />
      {big ? (
        <View style={styles.outside}>
          <Text style={[styles.outMinutes, tabular, { color: p.ink }]}>{`${minutesText} min`}</Text>
          <Text style={[styles.outUnits, tabular, { color: p.accent }]}>{unitsText}</Text>
        </View>
      ) : null}
      <Text style={[styles.caption, { color: p.muted }]}>
        {seg ? `Now timing ${seg.code}  ${formatClock(elapsedSeconds(seg.startedAt, now))}` : session ? 'Paused' : 'Tap a service to start'}
      </Text>
      <Legend lines={units.lines} tintOfCode={tintOfCode} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: space.l },
  outside: { alignItems: 'center', marginTop: space.m },
  outMinutes: { fontSize: 44, fontWeight: '600' },
  outUnits: { fontSize: 22, fontWeight: '600' },
  caption: { fontSize: 15, textAlign: 'center', marginTop: space.m, ...tabular },
});
