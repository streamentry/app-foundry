import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RADIUS, space, useLabTheme } from '../theme';
import { DashedLine, Segment, type Pt } from './Segment';

/** Points as fractions of the panel width (x) and pixels from the top (y), so the line spans any screen width. */
const SHAPE: readonly Pt[] = [{ x: 0.06, y: 78 }, { x: 0.27, y: 60 }, { x: 0.5, y: 34 }, { x: 0.73, y: 30 }, { x: 0.94, y: 28 }];
const MARKER_X = 0.6;

/** A decorative mini chart (graph paper, a rising-then-levelling line, one dashed marker). Hidden from screen readers. */
export function ChartGlyph() {
  const { p } = useLabTheme();
  const [width, setWidth] = useState(0);
  const points: readonly Pt[] = SHAPE.map((pt) => ({ x: Math.round(pt.x * width), y: pt.y }));
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.paper, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      {[24, 52, 80].map((y) => <View key={y} style={[styles.grid, { top: y, backgroundColor: p.grid }]} />)}
      {width > 0 ? (
        <>
          <DashedLine x={Math.round(MARKER_X * width)} top={8} height={92} color={p.muted} />
          {points.slice(1).map((to, i) => <Segment key={i} from={points[i] ?? to} to={to} color={p.accent} />)}
          {points.map((pt, i) => <View key={i} style={[styles.dot, { start: pt.x - 5, top: pt.y - 5, backgroundColor: p.accent }]} />)}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { height: 108, borderWidth: 1, borderRadius: RADIUS.panel, overflow: 'hidden', marginBottom: space.l },
  grid: { position: 'absolute', start: 0, end: 0, height: 1 },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5 },
});
