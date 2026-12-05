import { memo, useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useBorderTheme, type BorderPalette } from './theme';

export const CELL = 28;
export const GAP = 2;
export type PatternKind = 'solid' | 'diagonal' | 'dots' | 'cross';
export const PATTERNS: readonly PatternKind[] = ['solid', 'diagonal', 'dots', 'cross'];

const MARK = 0.4;

/** Pattern marks drawn with Views, in the accent colour at low strength so the code stays legible on top. */
export function PatternMarks({ kind, p }: { kind: PatternKind; p: BorderPalette }) {
  const mark = { backgroundColor: p.accent, opacity: MARK };
  if (kind === 'solid') return <View style={[StyleSheet.absoluteFill, { backgroundColor: p.accent, opacity: 0.22 }]} />;
  if (kind === 'diagonal') {
    return (
      <>
        {[3, 12, 21].map((top) => <View key={top} style={[styles.diagonal, mark, { top }]} />)}
      </>
    );
  }
  if (kind === 'dots') {
    return (
      <>
        {[[4, 4], [20, 4], [4, 20], [20, 20]].map(([x, y]) => <View key={`${x}${y}`} style={[styles.dot, mark, { start: x, top: y }]} />)}
      </>
    );
  }
  return (
    <>
      <View style={[styles.bar, mark, { start: 6, width: 2, top: 0, height: CELL }]} />
      <View style={[styles.bar, mark, { start: 20, width: 2, top: 0, height: CELL }]} />
      <View style={[styles.bar, mark, { top: 6, height: 2, start: 0, width: CELL }]} />
      <View style={[styles.bar, mark, { top: 20, height: 2, start: 0, width: CELL }]} />
    </>
  );
}

interface CellProps {
  readonly code: string | null;
  readonly pattern: PatternKind;
  readonly planned: boolean;
  readonly multiple: boolean;
  readonly today: boolean;
  /** Milliseconds to wait before this cell fills in, or null when it does not animate. */
  readonly fillDelay: number | null;
}

/** One day: a 28pt square with a pattern and a two-letter code when the person was somewhere. Planned days have a dashed edge. */
export const BandCell = memo(function BandCell({ code, pattern, planned, multiple, today, fillDelay }: CellProps) {
  const { p } = useBorderTheme();
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (fillDelay === null) { opacity.setValue(1); return; }
    opacity.setValue(0);
    Animated.timing(opacity, { toValue: 1, duration: 60, delay: fillDelay, useNativeDriver: true }).start();
  }, [fillDelay, opacity]);
  const edge = today ? p.ink : planned ? p.planned : p.rule;
  return (
    <View
      style={[styles.cell, { borderColor: edge, borderWidth: today ? 2.5 : 1, borderStyle: planned && !today ? 'dashed' : 'solid', backgroundColor: code && !planned ? p.well : 'transparent' }]}
    >
      {code ? (
        <Animated.View style={[StyleSheet.absoluteFill, styles.clip, { opacity }]}>
          {planned ? null : <PatternMarks kind={pattern} p={p} />}
          <Text style={[styles.code, { color: planned ? p.planned : p.ink }]}>{code}</Text>
          {multiple ? <View style={[styles.notch, { borderTopColor: p.ink }]} /> : null}
        </Animated.View>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  cell: { width: CELL, height: CELL, borderRadius: 4, overflow: 'hidden' },
  clip: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  code: { fontSize: 10, fontWeight: '800' },
  diagonal: { position: 'absolute', start: -8, width: 46, height: 2, transform: [{ rotate: '-45deg' }] },
  dot: { position: 'absolute', width: 4, height: 4, borderRadius: 2 },
  bar: { position: 'absolute' },
  notch: { position: 'absolute', top: 0, end: 0, width: 0, height: 0, borderTopWidth: 8, borderStartWidth: 8, borderStartColor: 'transparent' },
});
