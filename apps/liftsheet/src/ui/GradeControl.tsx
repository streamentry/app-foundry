import { useEffect, useRef, useState } from 'react';
import { Animated, I18nManager, Pressable, StyleSheet, Text, View, useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { Icon } from '@foundry/icons';
import { GRADE_WORDS, type Grade } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { useReduceMotion } from './motion';
import { GRADE_ICON, gradeColor, MIN_TARGET, STATE_WORD, space, useLiftTheme } from './theme';

export const CHOICES = ['ok', 'watch', 'fix'] as const;
type Choice = (typeof CHOICES)[number];

/** Above this text scale the three pills would not fit their words, so they wrap into a labelled list. */
const LIST_SCALE = 1.3;
const PILL_HEIGHT = 48;

function useSlide(index: number, pillWidth: number): Animated.Value {
  const reduce = useReduceMotion();
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  useEffect(() => {
    if (pillWidth <= 0) return;
    const target = Math.max(index, 0) * pillWidth * (I18nManager.isRTL ? -1 : 1);
    if (!placed.current || reduce) {
      x.setValue(target);
      placed.current = true;
      return;
    }
    Animated.timing(x, { toValue: target, duration: 140, useNativeDriver: true }).start();
  }, [index, pillWidth, reduce, x]);
  return x;
}

function Pill({ choice, selected, onPress, label, wide }: { choice: Choice; selected: boolean; onPress: () => void; label: string; wide: boolean }) {
  const { p } = useLiftTheme();
  const fg = selected ? p.onAccent : p.ink;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}: ${GRADE_WORDS[choice]}`}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={[wide ? styles.rowPill : styles.pill, wide && { backgroundColor: selected ? gradeColor(p, choice) : p.well }]}
    >
      <Icon name={GRADE_ICON[choice]} size={wide ? 22 : 16} color={selected ? p.onAccent : gradeColor(p, choice)} weight="bold" />
      <Text style={[styles.word, { color: fg }]}>{GRADE_WORDS[choice]}</Text>
    </Pressable>
  );
}

/**
 * OK, WATCH or FIX with one thumb tap. Each pill has a symbol and a word, so the grade never rests on colour alone. The
 * selected pill is a sliding indicator that jumps instead when the system asks for reduced motion.
 */
export function GradeControl({ value, onChange, label }: { value: Grade; onChange: (g: Choice) => void; label: string }) {
  const { p } = useLiftTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const index = value === 'ungraded' ? -1 : CHOICES.indexOf(value);
  const pillWidth = (width - 4) / CHOICES.length;
  const x = useSlide(index, pillWidth);
  const wide = fontScale >= LIST_SCALE;
  const pick = (c: Choice) => { if (c !== value) { hapticSelection(); onChange(c); } };
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);
  if (wide) {
    return (
      <View accessibilityRole="radiogroup" accessibilityLabel={`${label} grade`} style={styles.list}>
        {CHOICES.map((c) => <Pill key={c} choice={c} label={label} selected={c === value} wide onPress={() => pick(c)} />)}
      </View>
    );
  }
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={`${label} grade`} onLayout={onLayout} style={[styles.track, { backgroundColor: p.well }]}>
      {index >= 0 && width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, { width: pillWidth, backgroundColor: gradeColor(p, value), transform: [{ translateX: x }] }]}
        />
      ) : null}
      {CHOICES.map((c) => <Pill key={c} choice={c} label={label} selected={c === value} wide={false} onPress={() => pick(c)} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', width: 3 * 62, borderRadius: 10, padding: 2, minHeight: PILL_HEIGHT + 4 },
  indicator: { position: 'absolute', top: 2, bottom: 2, start: 2, borderRadius: 8 },
  pill: { flex: 1, minHeight: Math.max(PILL_HEIGHT, MIN_TARGET), alignItems: 'center', justifyContent: 'center', gap: 1 },
  word: { ...STATE_WORD, letterSpacing: 0.6 },
  list: { gap: space.s, alignSelf: 'stretch' },
  rowPill: { minHeight: PILL_HEIGHT, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.m },
});
