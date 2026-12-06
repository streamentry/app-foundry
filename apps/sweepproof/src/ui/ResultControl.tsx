import { useEffect, useRef, useState } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { ResultState } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { useReduceMotion } from './motion';
import { fonts, MIN_TARGET, space, useSweepTheme, type SweepPalette } from './theme';

type Choice = Exclude<ResultState, 'pending'>;

interface Segment { readonly state: Choice; readonly label: string; readonly full: string; readonly icon: IconName }

const SEGMENTS: readonly Segment[] = [
  { state: 'done', label: 'Done', full: 'Mark done', icon: 'done' },
  { state: 'skipped', label: 'Skip', full: 'Skip with a reason', icon: 'void' },
  { state: 'issue', label: 'Issue', full: 'Report an issue', icon: 'warning' },
];

const fillFor = (p: SweepPalette, s: Choice): string => (s === 'done' ? p.done : s === 'issue' ? p.issue : p.void);

function Segmented({ state, onSelect, taskName }: { state: ResultState; onSelect: (s: Choice) => void; taskName: string }) {
  const { p } = useSweepTheme();
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const index = SEGMENTS.findIndex((s) => s.state === state);
  const slide = useRef(new Animated.Value(Math.max(index, 0))).current;
  useEffect(() => {
    if (index < 0) return;
    Animated.timing(slide, { toValue: index, duration: reduce ? 0 : 140, useNativeDriver: true }).start();
  }, [index, reduce, slide]);
  const seg = width / 3;
  const dir = I18nManager.isRTL ? -1 : 1;
  const active = index >= 0 ? SEGMENTS[index] : undefined;
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={`Result for ${taskName}`}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: p.well, borderColor: p.rule }]}
    >
      {active && width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.pill, { width: seg, backgroundColor: fillFor(p, active.state), transform: [{ translateX: Animated.multiply(slide, seg * dir) }] }]}
        />
      ) : null}
      {SEGMENTS.map((s) => {
        const on = s.state === state;
        const color = on ? p.onAccent : p.ink;
        return (
          <Pressable
            key={s.state}
            accessibilityRole="radio"
            accessibilityLabel={`${s.full}: ${taskName}`}
            accessibilityState={{ checked: on }}
            onPress={() => { hapticSelection(); onSelect(s.state); }}
            style={styles.segment}
          >
            <Icon name={s.icon} size={18} color={color} weight="semibold" />
            <Text style={[styles.segmentText, { color }]}>{s.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Stacked({ state, onSelect, taskName }: { state: ResultState; onSelect: (s: Choice) => void; taskName: string }) {
  const { p } = useSweepTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={`Result for ${taskName}`} style={styles.stack}>
      {SEGMENTS.map((s) => {
        const on = s.state === state;
        const color = on ? p.onAccent : p.ink;
        return (
          <Pressable
            key={s.state}
            accessibilityRole="radio"
            accessibilityLabel={`${s.full}: ${taskName}`}
            accessibilityState={{ checked: on }}
            onPress={() => { hapticSelection(); onSelect(s.state); }}
            style={[styles.stackItem, { borderColor: on ? fillFor(p, s.state) : p.rule, backgroundColor: on ? fillFor(p, s.state) : p.panel }]}
          >
            <Icon name={s.icon} size={20} color={color} weight="semibold" />
            <Text style={[styles.segmentText, { color }]}>{s.full}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Done / Skip / Issue control. At large text sizes it becomes a labelled list. */
export function ResultControl(props: { state: ResultState; onSelect: (s: Choice) => void; taskName: string }) {
  const { fontScale } = useWindowDimensions();
  return fontScale > 1.3 ? <Stacked {...props} /> : <Segmented {...props} />;
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', minHeight: MIN_TARGET + 4, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  pill: { position: 'absolute', top: 0, bottom: 0, start: 0, borderRadius: 11 },
  segment: { flex: 1, minHeight: MIN_TARGET + 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs },
  segmentText: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700' },
  stack: { gap: space.s },
  stackItem: { minHeight: MIN_TARGET + 4, flexDirection: 'row', alignItems: 'center', gap: space.s, paddingHorizontal: space.m, borderWidth: 1.5, borderRadius: 12 },
});
