import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { markerFraction, type BandScale, type BoardStatus } from '../domain/board.ts';
import { useReduceMotion } from './motion.ts';
import { useHoldTheme } from './theme.ts';

const BAR_HEIGHT = 8;
const MARKER_WIDTH = 4;
const MARKER_HEIGHT = 18;
const SLIDE_MS = 200;

/**
 * The thermometer on a unit row: the allowed band as a green segment on a recessed track, with the last reading
 * marked on it. The marker slides to its place in 200 ms on the compositor (transform), or appears in place
 * when the system asks for reduced motion. The scale always reads low to high, left to right, in every locale.
 * It is decorative; the row's text states the reading, limits and status in words.
 */
export function BandBar({ scale, tenths, status }: { scale: BandScale; tenths: number | null; status: BoardStatus }) {
  const { p } = useHoldTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const fraction = tenths === null ? null : markerFraction(scale, tenths);

  useEffect(() => {
    if (width === 0 || fraction === null) return;
    const target = fraction * width - MARKER_WIDTH / 2;
    if (!placed.current || reduce) {
      x.setValue(target);
      placed.current = true;
      return;
    }
    Animated.timing(x, { toValue: target, duration: SLIDE_MS, useNativeDriver: true }).start();
  }, [fraction, width, reduce, x]);

  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  return (
    <View
      style={styles.wrap}
      onLayout={onLayout}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={[styles.track, { backgroundColor: p.well }]}>
        <View
          style={[styles.band, {
            backgroundColor: p.ok,
            left: `${scale.startFrac * 100}%`,
            width: `${(scale.endFrac - scale.startFrac) * 100}%`,
          }]}
        />
      </View>
      {fraction !== null ? (
        <Animated.View
          style={[styles.marker, {
            backgroundColor: status === 'out' ? p.out : p.ink,
            borderColor: p.panel,
            transform: [{ translateX: x }],
          }]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: MARKER_HEIGHT, justifyContent: 'center', direction: 'ltr' },
  track: { height: BAR_HEIGHT, borderRadius: BAR_HEIGHT / 2, overflow: 'hidden' },
  band: { position: 'absolute', top: 0, bottom: 0, opacity: 0.85 },
  marker: { position: 'absolute', left: 0, top: 0, width: MARKER_WIDTH, height: MARKER_HEIGHT, borderRadius: 2, borderWidth: 1 },
});
