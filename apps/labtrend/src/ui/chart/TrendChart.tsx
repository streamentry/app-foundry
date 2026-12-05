import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated, I18nManager, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import type { ChartModel, DecimalSep, ResultView, Test } from '../../domain/index.ts';
import { summaryFormat } from '../format';
import { hapticSelection } from '../haptics';
import { useReduceMotion } from '../motion';
import { useLabTheme } from '../theme';
import { AxisLabels, BandAndMarkers, ChartPoints, ChartSegments, type Frame } from './ChartLayers';

const HEIGHT = 244;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;
const GUTTER = 46;
const PAD_END = 22;

export interface TrendChartProps {
  readonly test: Test;
  readonly model: ChartModel;
  readonly views: ReadonlyMap<string, ResultView>;
  readonly selectedId: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly sep: DecimalSep;
  readonly thinLabels: boolean;
}

/** Fades the plot on a test switch (160 ms) and the newest point and segment on a new result (220 ms). No motion when reduced. */
function useChartMotion(testId: string, lastId: string | null): { plot: Animated.Value; fresh: Animated.Value } {
  const reduce = useReduceMotion();
  const plot = useRef(new Animated.Value(1)).current;
  const fresh = useRef(new Animated.Value(1)).current;
  const previous = useRef<{ testId: string; lastId: string | null } | null>(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = { testId, lastId };
    if (reduce || !before) return;
    if (before.testId !== testId) {
      plot.setValue(0);
      Animated.timing(plot, { toValue: 1, duration: 160, useNativeDriver: true }).start();
    } else if (before.lastId !== lastId && lastId !== null) {
      fresh.setValue(0);
      Animated.timing(fresh, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    }
  }, [testId, lastId, reduce, plot, fresh]);
  return { plot, fresh };
}

/** Finds the point nearest a touch and selects it with a light haptic. Reads the touch from the leading edge, so RTL works. */
function useScrub(model: ChartModel, frame: Frame, width: number, selectedId: string | null, onSelect: (id: string | null) => void) {
  const origin = useRef(0);
  const box = useRef<ComponentRef<typeof View>>(null);
  const measure = () => box.current?.measureInWindow((x) => { origin.current = x; });
  const move = (e: GestureResponderEvent) => {
    const raw = e.nativeEvent.pageX - origin.current;
    const fromStart = I18nManager.isRTL ? width - raw : raw;
    let bestId: string | null = null;
    let bestDistance = Infinity;
    for (const pt of model.points) {
      const distance = Math.abs(frame.gutter + pt.x * frame.plotW - fromStart);
      if (distance < bestDistance) { bestDistance = distance; bestId = pt.id; }
    }
    if (bestId !== null && bestId !== selectedId) { hapticSelection(); onSelect(bestId); }
  };
  return { box, measure, move };
}

/** The graph-paper chart: faint grid, the user's range as a tinted band, dashed medication markers, line and points. */
export function TrendChart({ test, model, views, selectedId, onSelect, sep, thinLabels }: TrendChartProps) {
  const { p } = useLabTheme();
  const [width, setWidth] = useState(0);
  const lastId = model.points[model.points.length - 1]?.id ?? null;
  const { plot, fresh } = useChartMotion(test.id, lastId);
  const fmt = useMemo(() => summaryFormat(sep), [sep]);
  const frame: Frame = { width, height: HEIGHT, gutter: GUTTER, padTop: PAD_TOP, padEnd: PAD_END, plotW: Math.max(0, width - GUTTER - PAD_END), plotH: HEIGHT - PAD_TOP - PAD_BOTTOM };
  const { box, measure, move } = useScrub(model, frame, width, selectedId, onSelect);
  return (
    <View
      ref={box}
      collapsable={false}
      onLayout={(e) => { setWidth(e.nativeEvent.layout.width); measure(); }}
      onTouchStart={measure}
      onTouchMove={move}
      style={[styles.paper, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      {width > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: plot }]}>
          <BandAndMarkers model={model} frame={frame} />
          <ChartSegments model={model} frame={frame} fresh={fresh} />
          <ChartPoints test={test} model={model} views={views} frame={frame} selectedId={selectedId} onSelect={onSelect} fmt={fmt} fresh={fresh} />
          <AxisLabels test={test} model={model} frame={frame} sep={sep} thin={thinLabels} />
        </Animated.View>
      ) : null}
    </View>
  );
}


const styles = StyleSheet.create({
  paper: { height: HEIGHT, borderTopWidth: 1, borderBottomWidth: 1, borderRadius: 0, width: '100%', overflow: 'hidden' },
});
