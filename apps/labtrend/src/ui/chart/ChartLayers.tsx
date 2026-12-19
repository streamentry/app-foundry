import type { ReactElement } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import type { ChartModel, DecimalSep, ResultView, SummaryFormat, Test } from '../../domain/index.ts';
import { pointLabel, previousPointId } from '../../domain/index.ts';
import { t } from '../../i18n';
import { dateText, valueText } from '../format';
import { hapticSelection } from '../haptics';
import { MIN_TARGET, tabular, useLabTheme } from '../theme';
import { DashedLine, Segment, type Pt } from './Segment';

/** Pixel frame of the plot area. Positions are distances from the leading edge and the top. */
export interface Frame {
  readonly width: number;
  readonly height: number;
  readonly gutter: number;
  readonly padTop: number;
  readonly padEnd: number;
  readonly plotW: number;
  readonly plotH: number;
}

const MAX_MARKERS = 14;
/** Above this many points the hit areas are dropped (scrubbing and the table still reach every value). */
const MAX_HIT_POINTS = 150;
const MAX_SEGMENTS = 300;
export const BREAK_PAD = 130;

const at = (f: Frame, x: number, y: number): Pt => ({ x: f.gutter + x * f.plotW, y: f.padTop + (1 - y) * f.plotH });

/** The graph paper, the user's range as a tinted band (not lines), dashed medication markers and unit-change labels. */
export function BandAndMarkers({ model, frame }: { model: ChartModel; frame: Frame }) {
  const { p } = useLabTheme();
  const { band } = model;
  return (
    <>
      {[0, 1, 2, 3].map((i) => <View key={i} style={[styles.grid, { start: frame.gutter, end: frame.padEnd, top: frame.padTop + (frame.plotH * i) / 3, backgroundColor: p.grid }]} />)}
      {band ? (
        <View style={[styles.band, { start: frame.gutter, width: frame.plotW, top: frame.padTop + (1 - band.to) * frame.plotH, height: Math.max(2, (band.to - band.from) * frame.plotH), backgroundColor: p.accent }]} />
      ) : null}
      {model.markers.slice(-MAX_MARKERS).map((m, i) => <DashedLine key={`${m.date}-${i}`} x={at(frame, m.x, 0).x} top={frame.padTop} height={frame.plotH} color={p.muted} />)}
      {model.breaks.map((b, i) => (
        <View key={i} pointerEvents="none" style={[styles.breakLabel, { start: Math.min(at(frame, b.x, 0).x, frame.width - BREAK_PAD), top: frame.padTop }]}>
          <Text numberOfLines={1} style={[styles.breakText, { color: p.ink, backgroundColor: p.well }]}>{`Unit: ${b.from || 'none'} to ${b.to || 'none'}`}</Text>
        </View>
      ))}
    </>
  );
}

/** Indexes of the points to draw a line through: all of them, or an even sample (always keeping the last) when there are very many. */
function drawnIndexes(count: number): number[] {
  if (count <= MAX_SEGMENTS) return Array.from({ length: count }, (_, i) => i);
  const stride = Math.ceil(count / MAX_SEGMENTS);
  const picked: number[] = [];
  for (let i = 0; i < count; i += stride) picked.push(i);
  if (picked[picked.length - 1] !== count - 1) picked.push(count - 1);
  return picked;
}

export function ChartSegments({ model, frame, fresh }: { model: ChartModel; frame: Frame; fresh: Animated.Value }) {
  const { p } = useLabTheme();
  const index = drawnIndexes(model.points.length);
  const lines: ReactElement[] = [];
  for (let k = 1; k < index.length; k += 1) {
    const a = model.points[index[k - 1] ?? 0];
    const b = model.points[index[k] ?? 0];
    if (!a || !b || a.group !== b.group) continue;
    const isNew = (index[k] ?? 0) === model.points.length - 1;
    lines.push(
      <Animated.View key={a.id} pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: isNew ? fresh : 1 }]}>
        <Segment from={at(frame, a.x, a.y)} to={at(frame, b.x, b.y)} color={p.accent} />
      </Animated.View>,
    );
  }
  return <>{lines}</>;
}

interface PointsProps {
  readonly test: Test;
  readonly model: ChartModel;
  readonly views: ReadonlyMap<string, ResultView>;
  readonly frame: Frame;
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly fmt: SummaryFormat;
  readonly fresh: Animated.Value;
}

/** Each point is a 10pt dot inside a 44pt invisible hit area, spoken as value, date and band. */
export function ChartPoints({ test, model, views, frame, selectedId, onSelect, fmt, fresh }: PointsProps) {
  const { p } = useLabTheme();
  const dense = model.points.length > MAX_HIT_POINTS;
  const last = model.points.length - 1;
  const previousId = previousPointId(model, selectedId);
  return (
    <>
      {model.points.map((pt, i) => {
        const view = views.get(pt.id);
        if (!view) return null;
        const c = at(frame, pt.x, pt.y);
        const on = pt.id === selectedId;
        // The result the selected one is compared with gets a hollow ring: shape, not colour, carries the meaning.
        const ring = pt.id === previousId;
        const dot = (
          <View
            style={[
              styles.dot, on ? styles.dotOn : null, dense && !on && !ring ? styles.dotSmall : null, ring ? styles.dotRing : null,
              { backgroundColor: ring ? p.panel : p.accent, borderColor: on || ring ? p.ink : p.panel },
            ]}
          />
        );
        return (
          <Animated.View key={pt.id} pointerEvents={dense ? 'none' : 'box-none'} style={[styles.hit, { start: c.x - MIN_TARGET / 2, top: c.y - MIN_TARGET / 2, opacity: i === last ? fresh : 1 }]}>
            {dense ? <View style={styles.hitInner}>{dot}</View> : (
              <Pressable
                accessibilityRole="button" accessibilityLabel={pointLabel(test, view, fmt, dateText(pt.date), t)} accessibilityState={{ selected: on }}
                onPress={() => { hapticSelection(); onSelect(on ? null : pt.id); }} style={styles.hitInner}
              >
                {dot}
              </Pressable>
            )}
          </Animated.View>
        );
      })}
    </>
  );
}

/** Value labels on the leading side and the span's first and last dates. At large text only the ends are labelled. */
export function AxisLabels({ test, model, frame, sep, thin }: { test: Test; model: ChartModel; frame: Frame; sep: DecimalSep; thin: boolean }) {
  const { p } = useLabTheme();
  const ticks = thin ? [model.ticks[0], model.ticks[2]] : model.ticks;
  const span = Math.max(1, model.axisMax - model.axisMin);
  return (
    <>
      {ticks.map((t, i) => (t === undefined ? null : (
        <Text key={i} style={[styles.axis, tabular, { color: p.muted, top: frame.padTop + (1 - (t - model.axisMin) / span) * frame.plotH - 8, start: 6 }]}>{valueText(t, test.decimals, sep)}</Text>
      )))}
      <Text style={[styles.axis, { color: p.muted, start: frame.gutter, top: frame.height - 26 }]}>{dateText(model.start)}</Text>
      <Text style={[styles.axis, { color: p.muted, end: frame.padEnd, top: frame.height - 26 }]}>{dateText(model.end)}</Text>
    </>
  );
}

const styles = StyleSheet.create({
  grid: { position: 'absolute', height: 1 },
  band: { position: 'absolute', opacity: 0.14 },
  axis: { position: 'absolute', fontSize: 12 },
  breakLabel: { position: 'absolute', maxWidth: 124 },
  breakText: { fontSize: 12, paddingHorizontal: 4, paddingVertical: 1, overflow: 'hidden' },
  hit: { position: 'absolute', width: MIN_TARGET, height: MIN_TARGET },
  hitInner: { width: MIN_TARGET, height: MIN_TARGET, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1.5 },
  dotSmall: { width: 6, height: 6, borderRadius: 3, borderWidth: 0 },
  dotOn: { width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
  dotRing: { width: 14, height: 14, borderRadius: 7, borderWidth: 2.5 },
});
