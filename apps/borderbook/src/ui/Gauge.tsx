import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useReduceMotion } from './motion';
import { tabular, useBorderTheme } from './theme';
import { useSweep } from './useSweep';

const SEGMENTS = 48;
const SWEEP_DEGREES = 240;
const START_DEGREES = 150;
const SIZE = 150;
const RADIUS = 62;
const STROKE = 10;
const SEGMENT_LENGTH = (2 * Math.PI * RADIUS * (SWEEP_DEGREES / 360)) / SEGMENTS + 1.5;
const CENTER = SIZE / 2;

interface GaugeProps {
  /** 0..1, used over limit. Over the limit shows a full arc. */
  readonly progress: number;
  readonly color: string;
  readonly big: string;
  readonly caption: string;
}

function segmentStyle(index: number, filled: boolean, color: string, empty: string) {
  const angle = START_DEGREES + ((index + 0.5) * SWEEP_DEGREES) / SEGMENTS;
  const rad = (angle * Math.PI) / 180;
  return {
    position: 'absolute' as const,
    width: SEGMENT_LENGTH,
    height: STROKE,
    left: CENTER + RADIUS * Math.cos(rad) - SEGMENT_LENGTH / 2,
    top: CENTER + RADIUS * Math.sin(rad) - STROKE / 2,
    borderRadius: 2,
    backgroundColor: filled ? color : empty,
    transform: [{ rotate: `${angle + 90}deg` }],
  };
}

/** A 240-degree arc drawn from small rotated segments (no SVG), with the days-left figure inside. Decorative: the card carries the label. */
export const Gauge = memo(function Gauge({ progress, color, big, caption }: GaugeProps) {
  const { p } = useBorderTheme();
  const reduce = useReduceMotion();
  const shown = useSweep(Math.max(0, Math.min(1, progress)), reduce);
  const filled = Math.round(shown * SEGMENTS);
  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: SEGMENTS }, (_, i) => <View key={i} style={segmentStyle(i, i < filled, color, p.rule)} />)}
      <View style={styles.center}>
        <Text style={[tabular, styles.big, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{big}</Text>
        <Text style={[styles.caption, { color: p.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>{caption}</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  box: { width: SIZE, height: 128 },
  center: { position: 'absolute', start: CENTER - 42, top: CENTER - 30, width: 84, alignItems: 'center' },
  big: { fontSize: 34, fontWeight: '700' },
  caption: { fontSize: 12, fontWeight: '600' },
});
