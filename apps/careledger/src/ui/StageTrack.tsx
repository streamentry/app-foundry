import { useEffect, useRef, useState } from 'react';
import { Animated, I18nManager, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { STATION_LABELS, type Station } from '../domain/index.ts';
import { useReduceMotion } from './motion';
import { microLabel, space, STATION_ICON, useLedgerTheme } from './theme';

const DOT = 12;
const CURRENT = 18;

/**
 * The paper trail for one bill: four stations joined by a 2pt rule. Passed stations are filled, the current one is a
 * larger accent dot that slides along the track in 180 ms (it jumps with reduced motion) and the word beneath it is bold.
 * Layout uses start/end semantics, so the track mirrors in right-to-left languages.
 */
export function StageTrack({ station, voided = false }: { station: Station; voided?: boolean }) {
  const { p } = useLedgerTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const first = useRef(true);
  const cell = width / STATION_LABELS.length;
  const flip = I18nManager.isRTL ? -1 : 1;
  const target = flip * (cell * station + cell / 2 - CURRENT / 2);

  useEffect(() => {
    if (cell === 0) return;
    if (first.current || reduce) {
      x.setValue(target);
      first.current = false;
      return;
    }
    Animated.timing(x, { toValue: target, duration: 180, useNativeDriver: true }).start();
  }, [target, cell, reduce, x]);

  return (
    <View
      accessible
      accessibilityLabel={voided ? 'Paper trail: void' : `Paper trail: ${STATION_LABELS[station]}, step ${station + 1} of ${STATION_LABELS.length}`}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={styles.dots}>
        <View style={[styles.rule, { backgroundColor: p.rule, start: cell / 2, end: cell / 2 }]} />
        {STATION_LABELS.map((label, i) => {
          const passed = !voided && i < station;
          return (
            <View key={label} style={styles.cell}>
              <View style={[styles.dot, { borderColor: passed ? p.settled : p.muted, backgroundColor: passed ? p.settled : p.canvas }]} />
            </View>
          );
        })}
        {!voided && width > 0 ? <Animated.View style={[styles.current, { backgroundColor: p.accent, transform: [{ translateX: x }] }]} /> : null}
      </View>
      <View style={styles.labels}>
        {STATION_LABELS.map((label, i) => (
          <View key={label} style={styles.cell}>
            <Icon name={STATION_ICON[i as Station]} size={16} color={!voided && i === station ? p.accent : p.muted} />
            <Text style={[microLabel, { color: !voided && i === station ? p.ink : p.muted, fontWeight: !voided && i === station ? '700' : '600' }]}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { height: CURRENT, flexDirection: 'row', alignItems: 'center' },
  rule: { position: 'absolute', height: 2, top: CURRENT / 2 - 1 },
  cell: { flex: 1, alignItems: 'center', gap: space.xs },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2 },
  current: { position: 'absolute', start: 0, top: 0, width: CURRENT, height: CURRENT, borderRadius: CURRENT / 2 },
  labels: { flexDirection: 'row', marginTop: space.s },
});
