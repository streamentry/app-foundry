import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Icon } from '@foundry/icons';
import { activeSegment, announceUnitReached, elapsedSeconds, minutesToNextUnit, unitsForMinutes, type Session } from '../domain/index.ts';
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

  // Announce only a rise in timed units while running, in the same session. Untimed taps and session switches
  // just record the new starting value.
  const timedUnits = unitsForMinutes(units.timedMinutes);
  const lastUnits = useRef<{ id: string; units: number } | null>(null);
  useEffect(() => {
    const previous = lastUnits.current;
    lastUnits.current = session ? { id: session.id, units: timedUnits } : null;
    if (running && session && previous?.id === session.id && timedUnits > previous.units) {
      AccessibilityInfo.announceForAccessibility(announceUnitReached(units.totalUnits, units.timedMinutes));
    }
  }, [session, timedUnits, units.totalUnits, units.timedMinutes, running]);

  const minutesText = count(units.timedMinutes);
  const unitsText = plural(units.totalUnits, 'unit', 'units');
  const showNext = session !== null && (running || units.timedMinutes > 0);
  const nextMinutes = minutesToNextUnit(units.timedMinutes);
  const nextText = `${nextMinutes === 1 ? '1 min' : `${count(nextMinutes)} min`} to unit ${count(units.totalUnits + 1)}`;
  const label = `${units.timedMinutes} timed minutes, ${units.totalUnits} units, lap ${dial.lap}`
    + (showNext ? `, ${nextMinutes === 1 ? '1 minute' : `${nextMinutes} minutes`} to unit ${units.totalUnits + 1}` : '');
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
      {showNext ? (
        <View style={styles.nextRow}>
          <Icon name="timer" size={14} color={p.muted} />
          <Text style={[styles.nextCaption, tabular, { color: p.muted }]}>{nextText}</Text>
        </View>
      ) : null}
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
  nextRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: space.xs },
  nextCaption: { fontSize: 14 },
});
