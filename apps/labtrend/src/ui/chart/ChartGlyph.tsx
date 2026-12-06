import { StyleSheet, View } from 'react-native';
import { RADIUS, space, useLabTheme } from '../theme';
import { DashedLine, Segment, type Pt } from './Segment';

const POINTS: readonly Pt[] = [{ x: 14, y: 78 }, { x: 52, y: 60 }, { x: 92, y: 34 }, { x: 132, y: 30 }, { x: 170, y: 28 }];

/** A decorative mini chart (graph paper, a rising-then-levelling line, one dashed marker). Hidden from screen readers. */
export function ChartGlyph() {
  const { p } = useLabTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.paper, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      {[24, 52, 80].map((y) => <View key={y} style={[styles.grid, { top: y, backgroundColor: p.grid }]} />)}
      <DashedLine x={110} top={8} height={92} color={p.muted} />
      {POINTS.slice(1).map((to, i) => <Segment key={i} from={POINTS[i] ?? to} to={to} color={p.accent} />)}
      {POINTS.map((pt, i) => <View key={i} style={[styles.dot, { start: pt.x - 5, top: pt.y - 5, backgroundColor: p.accent }]} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: { height: 108, borderWidth: 1, borderRadius: RADIUS.panel, overflow: 'hidden', marginBottom: space.l },
  grid: { position: 'absolute', start: 0, end: 0, height: 1 },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5 },
});
