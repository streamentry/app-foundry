import { memo, useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { DIAL_BARS, THRESHOLD_BAR, type DialState } from '../domain/index.ts';
import { useReduceMotion } from './motion';
import { tabular, tintAt, useUnitTheme } from './theme';

const BAR_DEGREES = 360 / DIAL_BARS;

/**
 * The ring is 60 bars drawn from Views. Each bar sits in a full-size wrapper that rotates about the dial centre,
 * so the ring fills clockwise in every locale (no left/right offsets that a right-to-left layout would mirror).
 */
const Bars = memo(function Bars({ colors, size, stroke }: { colors: readonly string[]; size: number; stroke: number }) {
  return (
    <>
      {colors.map((color, i) => (
        <View key={i} pointerEvents="none" style={[styles.wrapper, { transform: [{ rotate: `${i * BAR_DEGREES}deg` }] }]}>
          <View style={{ width: Math.max(4, (size * Math.PI) / DIAL_BARS / 2.4), height: stroke, borderRadius: 4, backgroundColor: color }} />
        </View>
      ))}
    </>
  );
});

export interface DialProps {
  readonly state: DialState;
  /** Maps a segment index (as in `state.bars`) to a palette tint index. */
  readonly tintOf: (segmentIndex: number) => number;
  readonly size: number;
  readonly minutes: number;
  readonly units: number;
  readonly minutesText: string;
  readonly unitsText: string;
  /** True when the large-text layout puts the figures below the dial instead of inside it. */
  readonly figuresOutside: boolean;
  readonly label: string;
  /** Increases each time the 8-minute tick is crossed, to pulse it once. */
  readonly pulseKey: number;
}

function useTickPulse(pulseKey: number): Animated.Value {
  const scale = useRef(new Animated.Value(1)).current;
  const reduce = useReduceMotion();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (reduce || pulseKey === 0) return;
    Animated.sequence([
      Animated.timing(scale, { toValue: 1.9, duration: 140, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, speed: 14, bounciness: 6, useNativeDriver: true }),
    ]).start();
  }, [pulseKey, reduce, scale]);
  return scale;
}

export function Dial({ state, tintOf, size, minutesText, unitsText, figuresOutside, label, pulseKey }: DialProps) {
  const { p } = useUnitTheme();
  const stroke = Math.round(size * 0.07);
  const barsKey = state.bars.join(',');
  const colors = useMemo(
    () => state.bars.map((segment) => (segment < 0 ? p.well : tintAt(p, tintOf(segment)))),
    [barsKey, p, tintOf],
  );
  const scale = useTickPulse(pulseKey);
  const ringPad = Math.round(size * 0.06);
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={label} style={{ width: size, height: size, alignSelf: 'center' }}>
      <View style={[styles.fill, { padding: ringPad }]}>
        <View style={styles.fill}><Bars colors={colors} size={size - ringPad * 2} stroke={stroke} /></View>
      </View>
      <View pointerEvents="none" style={[styles.wrapper, { transform: [{ rotate: `${THRESHOLD_BAR * BAR_DEGREES}deg` }] }]}>
        <Animated.View style={{ width: 4, height: stroke + ringPad + 6, marginTop: -2, borderRadius: 2, backgroundColor: p.ink, transform: [{ scaleY: scale }] }} />
      </View>
      {figuresOutside ? null : (
        <View pointerEvents="none" style={styles.center}>
          <Text style={[styles.minutes, tabular, { color: p.ink, fontSize: Math.round(size * 0.215) }]} numberOfLines={1} adjustsFontSizeToFit>{minutesText}</Text>
          <Text style={[styles.units, tabular, { color: p.accent, fontSize: Math.round(size * 0.085) }]} numberOfLines={1} adjustsFontSizeToFit>{unitsText}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill },
  wrapper: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: '22%' },
  minutes: { fontWeight: '600', textAlign: 'center' },
  units: { fontWeight: '600', textAlign: 'center', marginTop: 2 },
});
