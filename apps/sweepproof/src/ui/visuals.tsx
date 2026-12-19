import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { segmentsLabel, visitSegments, type SegmentKind } from '../domain/segments.ts';
import type { VisitCounts } from '../domain/types.ts';
import { useReduceMotion } from './motion';
import { fonts, space, STATE_ICON, STATE_WORD, stateColor, tabular, useSweepTheme, type StateKey, type SweepPalette } from './theme';

/** State as a symbol and a word on a tinted pill. Colour is never the only signal. */
export function StateChip({ state, detail }: { state: StateKey; detail?: string }) {
  const { p } = useSweepTheme();
  const color = stateColor(p, state);
  const word = detail ? `${STATE_WORD[state]} ${detail}` : STATE_WORD[state];
  return (
    <View accessible accessibilityLabel={`Status: ${word}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={STATE_ICON[state]} size={16} color={color} weight="bold" />
      <Text style={[styles.chipText, { color }]}>{word}</Text>
    </View>
  );
}

const LEGEND: Readonly<Record<SegmentKind, { word: string; icon: IconName }>> = {
  done: { word: 'Done', icon: 'done' },
  skipped: { word: 'Skipped', icon: 'void' },
  issue: { word: 'Issues', icon: 'warning' },
  pending: { word: 'Not marked', icon: 'todo' },
};

const LEGEND_ORDER: readonly SegmentKind[] = ['done', 'skipped', 'issue', 'pending'];

const fillFor = (p: SweepPalette, kind: SegmentKind): string =>
  kind === 'done' ? p.done : kind === 'skipped' ? p.void : kind === 'issue' ? p.issue : p.well;

const inkFor = (p: SweepPalette, kind: SegmentKind): string =>
  kind === 'done' ? p.done : kind === 'skipped' ? p.void : kind === 'issue' ? p.issue : p.muted;

/**
 * Visit result breakdown: one proportional bar and a wrapping legend. The bar is a single element
 * with the full spoken summary; the legend repeats it visually, so screen readers skip it.
 */
export function VisitBar({ counts }: { counts: VisitCounts }) {
  const { p } = useSweepTheme();
  const segments = visitSegments(counts);
  const numbers: Readonly<Record<SegmentKind, number>> = { done: counts.done, skipped: counts.skipped, issue: counts.issues, pending: counts.pending };
  return (
    <View style={styles.visitBar}>
      <View accessible accessibilityLabel={segmentsLabel(counts)} style={[styles.bar, { backgroundColor: p.well }]}>
        {segments.map((s) => (
          <View
            key={s.kind}
            style={[
              styles.segment,
              { flex: s.count, backgroundColor: fillFor(p, s.kind) },
              s.kind === 'pending' ? { borderWidth: StyleSheet.hairlineWidth, borderColor: p.rule } : null,
            ]}
          />
        ))}
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {LEGEND_ORDER.map((kind) => (
          <View key={kind} style={styles.legendItem}>
            <Icon name={LEGEND[kind].icon} size={16} color={inkFor(p, kind)} weight="bold" />
            <Text style={[styles.legendText, tabular, { color: p.ink }]}>{`${LEGEND[kind].word} ${numbers[kind]}`}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const AREA_ICONS: readonly (readonly [RegExp, IconName])[] = [
  [/entry|door|lobby|reception/i, 'door'],
  [/rest ?room|bath|toilet|wc/i, 'bathtub'],
  [/kitchen|break|pantry/i, 'fridge'],
  [/floor|vacuum|mop|carpet/i, 'broom'],
  [/trash|waste|bin|recycl/i, 'delete'],
  [/window|glass/i, 'sun'],
  [/office|desk|meeting/i, 'sofa'],
  [/stair/i, 'stairs'],
];

/** Pictogram for a checklist area, chosen from its name. Falls back to a list symbol. */
export function areaIcon(name: string): IconName {
  return AREA_ICONS.find(([pattern]) => pattern.test(name))?.[1] ?? 'list';
}

export function GlyphTile({ icon, size = 44, tint }: { icon: IconName; size?: number; tint?: string }) {
  const { p } = useSweepTheme();
  return (
    <View style={[styles.tile, { width: size, height: size, borderRadius: size / 3.2, backgroundColor: p.well }]}>
      <Icon name={icon} size={Math.round(size * 0.52)} color={tint ?? p.accent} />
    </View>
  );
}

const TICKS = 36;

/**
 * Progress ring drawn from Views: 36 ticks, filled clockwise. A change fills over 200ms using a
 * native-driven opacity per tick; with reduced motion it jumps.
 */
export function ProgressRing({ done, total, size = 120 }: { done: number; total: number; size?: number }) {
  const { p } = useSweepTheme();
  const reduce = useReduceMotion();
  const filled = total === 0 ? 0 : Math.round((Math.min(done, total) / total) * TICKS);
  const progress = useRef(new Animated.Value(filled)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: filled, duration: reduce ? 0 : 200, useNativeDriver: true }).start();
  }, [filled, reduce, progress]);
  const tickLen = Math.round(size * 0.12);
  const radius = size / 2 - tickLen / 2 - 2;
  const description = total === 0 ? 'No sites expected today' : `${done} of ${total} sites done today`;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={description}
      accessibilityValue={total === 0 ? { text: description } : { min: 0, max: total, now: Math.min(done, total), text: description }}
      style={{ width: size, height: size }}
    >
      {Array.from({ length: TICKS }, (_, i) => {
        const base = { position: 'absolute' as const, left: size / 2 - 2, top: size / 2 - tickLen / 2, width: 4, height: tickLen, borderRadius: 2, transform: [{ rotate: `${(i * 360) / TICKS}deg` }, { translateY: -radius }] };
        return (
          <View key={i} style={base}>
            <View style={[StyleSheet.absoluteFill, { borderRadius: 2, backgroundColor: p.rule }]} />
            <Animated.View
              style={[StyleSheet.absoluteFill, { borderRadius: 2, backgroundColor: p.done, opacity: progress.interpolate({ inputRange: [i, i + 1], outputRange: [0, 1], extrapolate: 'clamp' }) }]}
            />
          </View>
        );
      })}
      <View style={[StyleSheet.absoluteFill, styles.ringCenter]}>
        <Text style={[styles.ringValue, tabular, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit>
          {total === 0 ? '0' : `${done}/${total}`}
        </Text>
        <Text style={[styles.ringLabel, { color: p.muted }]}>{total === 0 ? 'none today' : 'done'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
  chipText: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700', letterSpacing: 0.4 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  ringCenter: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: '24%' },
  ringValue: { fontFamily: fonts.heading, fontSize: 32, fontWeight: '700' },
  ringLabel: { fontFamily: fonts.body, fontSize: 13, marginTop: -space.xs },
  visitBar: { marginTop: space.s, gap: space.s },
  bar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden' },
  segment: { height: '100%' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  legendText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20 },
});
