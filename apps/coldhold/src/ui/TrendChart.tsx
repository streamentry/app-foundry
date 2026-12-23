import { useState } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import type { ChartModel } from '../domain/trend.ts';
import { fonts, radius, space, tabular, useHoldTheme } from './theme.ts';
import { Text } from './Text';

const HEIGHT = 180;
const DOT = 8;
const STROKE = 2.5;
/** Above this many readings the dots would touch, so only readings outside the limits keep one. */
const MAX_DOTS = 40;

interface Pt { readonly x: number; readonly y: number }

function Segment({ from, to, color }: { from: Pt; to: Pt; color: ColorValue }) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  // Round ends reach half a stroke past both points, so neighbouring segments join without a gap.
  const length = Math.hypot(dx, dy) + STROKE;
  return (
    <View
      style={{
        position: 'absolute', width: length, height: STROKE, borderRadius: STROKE / 2, backgroundColor: color,
        left: (from.x + to.x) / 2 - length / 2, top: (from.y + to.y) / 2 - STROKE / 2, transform: [{ rotate: `${(Math.atan2(dy, dx) * 180) / Math.PI}deg` }],
      }}
    />
  );
}

/**
 * Readings over time against the allowed band. Time always runs left to right, as on the thermometer band. It is
 * hidden from screen readers: the figures and the list under it say the same in words.
 */
export function TrendChart({ model, maxLabel, minLabel, fromLabel, toLabel }: {
  model: ChartModel; maxLabel: string | null; minLabel: string | null; fromLabel: string; toLabel: string;
}) {
  const { p } = useHoldTheme();
  const [width, setWidth] = useState(0);
  const inner = Math.max(0, width - DOT * 2);
  const points = model.points.map((pt) => ({ ...pt, px: DOT + pt.x * inner, py: pt.y * HEIGHT }));
  const [top, bottom] = [model.bandTop * HEIGHT, model.bandBottom * HEIGHT];
  const label = [styles.label, tabular, { color: p.muted }];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.chart}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[styles.plot, { backgroundColor: p.well }]}>
        <View style={[styles.band, { top, height: bottom - top, backgroundColor: p.okSoft }]} />
        {model.bandTop > 0 ? <View style={[styles.limit, { top, backgroundColor: p.ok }]} /> : null}
        {model.bandBottom < 1 ? <View style={[styles.limit, { top: bottom, backgroundColor: p.ok }]} /> : null}
        {width > 0 ? points.slice(1).map((pt, i) => {
          const before = points[i];
          return before ? <Segment key={pt.id} from={{ x: before.px, y: before.py }} to={{ x: pt.px, y: pt.py }} color={p.accent} /> : null;
        }) : null}
        {width > 0 ? points.filter((pt) => pt.out || points.length <= MAX_DOTS).map((pt) => (
          <View key={pt.id} style={[styles.dot, { left: pt.px - DOT / 2, top: pt.py - DOT / 2, backgroundColor: pt.out ? p.out : p.accent, borderColor: p.panel }, pt.out && styles.dotOut]} />
        )) : null}
        {maxLabel ? <Text maxFontSizeMultiplier={1.3} style={[label, styles.onLine, { bottom: HEIGHT - top + 2 }]}>{maxLabel}</Text> : null}
        {minLabel ? <Text maxFontSizeMultiplier={1.3} style={[label, styles.onLine, { top: bottom + 2 }]}>{minLabel}</Text> : null}
      </View>
      <View style={styles.axis}>
        <Text maxFontSizeMultiplier={1.3} style={label}>{fromLabel}</Text>
        <Text maxFontSizeMultiplier={1.3} style={label}>{toLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: { height: HEIGHT, borderRadius: radius.control, overflow: 'hidden' },
  chart: { direction: 'ltr', gap: space.xs },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
  label: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17 },
  onLine: { position: 'absolute', left: space.s },
  band: { position: 'absolute', left: 0, right: 0 },
  limit: { position: 'absolute', left: 0, right: 0, height: 1, opacity: 0.6 },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 1 },
  dotOut: { width: DOT + 4, height: DOT + 4, borderRadius: DOT / 2 + 2, marginLeft: -2, marginTop: -2, borderWidth: 2 },
});
